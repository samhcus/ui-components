"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { ArrowUUpLeft, ArrowUUpRight, Moon, Sun, Trash, X } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";
import { SITE_RESET_EVENT } from "@/lib/site-reset";

type Point = { x: number; y: number; width: number };
type Stroke = { erase: boolean; color: string; alpha: number; points: Point[] };
type BoardPoint = { x: number; y: number };
type ResizeDirection = "nw" | "ne" | "sw" | "se";
type BoardFrame = { x: number; y: number; width: number; height: number };

type WhiteboardProps = {
  open: boolean;
  onClose: () => void;
  toolbarRef: RefObject<HTMLDivElement | null>;
  drawing: boolean;
  tool: "pen" | "eraser";
  color: string;
  width: number;
  alpha: number;
};

const MIN_WIDTH = 280;
const MIN_HEIGHT = 220;
const DEFAULT_FRAME: BoardFrame = { x: 24, y: 96, width: MIN_WIDTH, height: MIN_HEIGHT };
const MAX_ZOOM = 2;
const MIN_ZOOM = 0.5;
const panelButton = "grid h-8 w-8 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-foreground/10 hover:text-foreground disabled:pointer-events-none disabled:opacity-25";

function drawStroke(target: CanvasRenderingContext2D, stroke: Stroke, zoom: number, offset: BoardPoint, scratch: HTMLCanvasElement) {
  const { points } = stroke;
  if (!points.length) return;
  if (scratch.width !== target.canvas.width || scratch.height !== target.canvas.height) {
    scratch.width = target.canvas.width;
    scratch.height = target.canvas.height;
  }
  const ctx = scratch.getContext("2d");
  if (!ctx) return;
  ctx.resetTransform();
  ctx.clearRect(0, 0, scratch.width, scratch.height);
  ctx.setTransform(target.getTransform());
  ctx.strokeStyle = stroke.color;
  ctx.fillStyle = stroke.color;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const first = points[0];
  ctx.beginPath();
  ctx.arc(offset.x + first.x * zoom, offset.y + first.y * zoom, (first.width * zoom) / 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = first.width * zoom;
  ctx.beginPath();
  ctx.moveTo(offset.x + first.x * zoom, offset.y + first.y * zoom);
  for (let i = 1; i < points.length; i += 1) {
    const previous = points[i - 1];
    const current = points[i];
    const midpoint = { x: (previous.x + current.x) / 2, y: (previous.y + current.y) / 2 };
    ctx.quadraticCurveTo(offset.x + previous.x * zoom, offset.y + previous.y * zoom,
      offset.x + midpoint.x * zoom, offset.y + midpoint.y * zoom);
  }
  if (points.length > 1) {
    const last = points.at(-1)!;
    ctx.lineTo(offset.x + last.x * zoom, offset.y + last.y * zoom);
  }
  ctx.stroke();
  // Composite the entire stroke once so translucent segment joins never darken.
  target.save();
  target.resetTransform();
  target.globalCompositeOperation = stroke.erase ? "destination-out" : "source-over";
  target.globalAlpha = stroke.erase ? 1 : stroke.alpha;
  target.drawImage(scratch, 0, 0);
  target.restore();
}

export function Whiteboard({ open, onClose, toolbarRef, drawing, tool, color, width, alpha }: WhiteboardProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const committedRef = useRef<HTMLCanvasElement | null>(null);
  const scratchRef = useRef<HTMLCanvasElement | null>(null);
  const paintFrameRef = useRef(0);
  const zoomRef = useRef(1);
  const offsetRef = useRef<BoardPoint>({ x: 0, y: 0 });
  const viewportRef = useRef<HTMLDivElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const dragRef = useRef<{ x: number; y: number; startX: number; startY: number } | null>(null);
  const resizeRef = useRef<{ direction: ResizeDirection; x: number; y: number; width: number; height: number; startX: number; startY: number } | null>(null);
  const drawingRef = useRef(false);
  const currentRef = useRef<Stroke | null>(null);
  const strokesRef = useRef<Stroke[]>([]);
  const redoRef = useRef<Stroke[]>([]);
  const lastPointRef = useRef<BoardPoint | null>(null);
  const [strokesVersion, setStrokesVersion] = useState(0);
  const [history, setHistory] = useState({ strokes: 0, redo: 0 });
  const [paper, setPaper] = useState<"light" | "dark">("light");
  const [zoom, setZoom] = useState(1);
  const [frame, setFrame] = useState<BoardFrame>(DEFAULT_FRAME);
  const position = { x: frame.x, y: frame.y };
  const size = { width: frame.width, height: frame.height };
  const [engaged, setEngaged] = useState(false);

  const constrain = useCallback((candidate: BoardFrame): BoardFrame => {
    const gap = 12;
    const width = Math.min(candidate.width, Math.max(1, window.innerWidth - gap * 2));
    const x = Math.max(gap, Math.min(window.innerWidth - width - gap, candidate.x));
    const toolbar = toolbarRef.current?.getBoundingClientRect();
    const crossesToolbar = toolbar && x + width > toolbar.left - gap && x < toolbar.right + gap;
    const bottom = crossesToolbar ? toolbar.top - gap : window.innerHeight - gap;
    const height = Math.min(candidate.height, Math.max(1, bottom - gap));
    const y = Math.max(gap, Math.min(bottom - height, candidate.y));
    return { x, y, width, height };
  }, [toolbarRef]);

  const present = useCallback(() => {
    const canvas = canvasRef.current;
    const committed = committedRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !committed || !ctx) return;
    ctx.resetTransform();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(committed, 0, 0);
    if (currentRef.current) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      scratchRef.current ??= document.createElement("canvas");
      drawStroke(ctx, currentRef.current, zoomRef.current, offsetRef.current, scratchRef.current);
    }
  }, []);
  const schedulePresent = useCallback(() => {
    if (paintFrameRef.current) return;
    paintFrameRef.current = requestAnimationFrame(() => { paintFrameRef.current = 0; present(); });
  }, [present]);

  const redraw = useCallback(() => {
    const canvas = canvasRef.current;
    const viewport = viewportRef.current;
    if (!canvas || !viewport) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const logicalWidth = viewport.clientWidth;
    const logicalHeight = viewport.clientHeight;
    if (!logicalWidth || !logicalHeight) return;
    const pixelWidth = Math.round(logicalWidth * dpr);
    const pixelHeight = Math.round(logicalHeight * dpr);
    // Zoom changes the artwork, never the canvas hit area. Shrinking the canvas
    // left most of the board undrawable after wheel zoom-out.
    if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
    if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
    canvas.style.width = `${logicalWidth}px`;
    canvas.style.height = `${logicalHeight}px`;
    committedRef.current ??= document.createElement("canvas");
    const committed = committedRef.current;
    if (committed.width !== pixelWidth) committed.width = pixelWidth;
    if (committed.height !== pixelHeight) committed.height = pixelHeight;
    const ctx = committed.getContext("2d");
    if (!ctx) return;
    ctx.resetTransform();
    ctx.clearRect(0, 0, committed.width, committed.height);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    scratchRef.current ??= document.createElement("canvas");
    for (const stroke of strokesRef.current) drawStroke(ctx, stroke, zoomRef.current, offsetRef.current, scratchRef.current);
    present();
  }, [present]);

  useEffect(() => {
    if (!open) return;
    redraw();
    const viewport = viewportRef.current;
    if (!viewport) return;
    const observer = new ResizeObserver(redraw);
    observer.observe(viewport);
    return () => observer.disconnect();
  }, [open, redraw]);

  useEffect(() => {
    if (!open) return;
    let pending = 0;
    const fit = () => {
      cancelAnimationFrame(pending);
      pending = requestAnimationFrame(() => setFrame((current) => {
        const next = constrain(current);
        return Object.keys(next).every((key) => next[key as keyof BoardFrame] === current[key as keyof BoardFrame]) ? current : next;
      }));
    };
    fit();
    const observer = new ResizeObserver(fit);
    if (toolbarRef.current) observer.observe(toolbarRef.current);
    window.addEventListener("resize", fit);
    return () => {
      cancelAnimationFrame(pending);
      observer.disconnect();
      window.removeEventListener("resize", fit);
    };
  }, [constrain, open, toolbarRef]);

  useEffect(() => {
    if (!open) return;
    redraw();
  }, [paper, redraw, open, strokesVersion, zoom]);

  useEffect(() => () => cancelAnimationFrame(paintFrameRef.current), []);

  const point = (event: { clientX: number; clientY: number }, canvas: HTMLCanvasElement): BoardPoint => {
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) * canvas.clientWidth / rect.width;
    const y = (event.clientY - rect.top) * canvas.clientHeight / rect.height;
    return { x: (x - offsetRef.current.x) / zoomRef.current, y: (y - offsetRef.current.y) / zoomRef.current };
  };

  const onDrawDown = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const next = point(event, event.currentTarget);
    drawingRef.current = true;
    lastPointRef.current = next;
    currentRef.current = { erase: tool === "eraser", color, alpha, points: [{ ...next, width: tool === "eraser" ? Math.max(width * 2.5, 20) : width }] };
    schedulePresent();
  };
  const onDrawMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || !currentRef.current || !lastPointRef.current) return;
    const current = currentRef.current;
    const samples = event.nativeEvent.getCoalescedEvents?.() ?? [];
    for (const sample of samples.length ? samples : [event.nativeEvent]) {
      const next = point(sample, event.currentTarget);
      if (Math.hypot(next.x - lastPointRef.current.x, next.y - lastPointRef.current.y) < 0.35) continue;
      current.points.push({ ...next, width: current.erase ? Math.max(width * 2.5, 20) : width });
      lastPointRef.current = next;
    }
    schedulePresent();
  };
  const onBoardWheel = useCallback((event: WheelEvent) => {
    event.preventDefault();
    const direction = event.deltaY > 0 ? -1 : 1;
    const previous = zoomRef.current;
    const next = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Number((previous + direction * 0.1).toFixed(2))));
    if (next === previous || !viewportRef.current) return;
    const viewport = viewportRef.current;
    const rect = viewport.getBoundingClientRect();
    const x = (event.clientX - rect.left) * viewport.clientWidth / rect.width;
    const y = (event.clientY - rect.top) * viewport.clientHeight / rect.height;
    offsetRef.current = {
      x: x - (x - offsetRef.current.x) * next / previous,
      y: y - (y - offsetRef.current.y) * next / previous,
    };
    zoomRef.current = next;
    setZoom(next);
  }, []);
  useEffect(() => {
    const section = sectionRef.current;
    if (!open || !section) return;
    section.addEventListener("wheel", onBoardWheel, { passive: false });
    return () => section.removeEventListener("wheel", onBoardWheel);
  }, [onBoardWheel, open]);
  const finishStroke = () => {
    if (!drawingRef.current || !currentRef.current) return;
    strokesRef.current.push(currentRef.current);
    redoRef.current = [];
    drawingRef.current = false;
    currentRef.current = null;
    lastPointRef.current = null;
    setHistory({ strokes: strokesRef.current.length, redo: 0 });
    setStrokesVersion((version) => version + 1);
    redraw();
  };

  const undo = () => { const stroke = strokesRef.current.pop(); if (!stroke) return; redoRef.current.push(stroke); setHistory({ strokes: strokesRef.current.length, redo: redoRef.current.length }); setStrokesVersion((version) => version + 1); };
  const redo = () => { const stroke = redoRef.current.pop(); if (!stroke) return; strokesRef.current.push(stroke); setHistory({ strokes: strokesRef.current.length, redo: redoRef.current.length }); setStrokesVersion((version) => version + 1); };
  const clear = useCallback(() => { strokesRef.current = []; redoRef.current = []; currentRef.current = null; drawingRef.current = false; setHistory({ strokes: 0, redo: 0 }); setStrokesVersion((version) => version + 1); }, []);
  useEffect(() => {
    const reset = () => {
      clear();
      dragRef.current = null;
      resizeRef.current = null;
      lastPointRef.current = null;
      setPaper("light");
      zoomRef.current = 1;
      offsetRef.current = { x: 0, y: 0 };
      setZoom(1);
      setFrame({ ...DEFAULT_FRAME });
      setEngaged(false);
    };
    window.addEventListener(SITE_RESET_EVENT, reset);
    return () => window.removeEventListener(SITE_RESET_EVENT, reset);
  }, [clear]);

  const onDragStart = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || (event.target as HTMLElement).closest("button")) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = { x: position.x, y: position.y, startX: event.clientX, startY: event.clientY };
  };
  const onDragMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const start = dragRef.current;
    if (!start) return;
    setFrame((current) => constrain({ ...current, x: start.x + event.clientX - start.startX, y: start.y + event.clientY - start.startY }));
  };
  const onDragEnd = () => { dragRef.current = null; };
  const onDragKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const step = event.shiftKey ? 32 : 8;
    const dx = event.key === "ArrowLeft" ? -step : event.key === "ArrowRight" ? step : 0;
    const dy = event.key === "ArrowUp" ? -step : event.key === "ArrowDown" ? step : 0;
    if (!dx && !dy) return;
    event.preventDefault();
    setFrame((current) => constrain({ ...current, x: current.x + dx, y: current.y + dy }));
  };

  const onResizeStart = (direction: ResizeDirection) => (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    resizeRef.current = { direction, x: position.x, y: position.y, width: size.width, height: size.height, startX: event.clientX, startY: event.clientY };
  };
  const onResizeMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const start = resizeRef.current;
    if (!start) return;
    const dx = event.clientX - start.startX;
    const dy = event.clientY - start.startY;
    const east = start.direction.includes("e");
    const south = start.direction.includes("s");
    const nextWidth = Math.max(MIN_WIDTH, Math.min(window.innerWidth - 24, start.width + (east ? dx : -dx)));
    const nextHeight = Math.max(MIN_HEIGHT, Math.min(window.innerHeight - 76, start.height + (south ? dy : -dy)));
    setFrame(constrain({
      x: east ? start.x : start.x + start.width - nextWidth,
      y: south ? start.y : start.y + start.height - nextHeight,
      width: nextWidth,
      height: nextHeight,
    }));
  };
  const onResizeEnd = () => { resizeRef.current = null; };
  const onResizeKeyDown = (direction: ResizeDirection) => (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) return;
    event.preventDefault();
    const step = event.shiftKey ? 32 : 8;
    const horizontal = event.key === "ArrowLeft" ? -step : event.key === "ArrowRight" ? step : 0;
    const vertical = event.key === "ArrowUp" ? -step : event.key === "ArrowDown" ? step : 0;
    const east = direction.includes("e");
    const south = direction.includes("s");
    const nextWidth = Math.max(MIN_WIDTH, Math.min(window.innerWidth - 24, size.width + (east ? horizontal : -horizontal)));
    const nextHeight = Math.max(MIN_HEIGHT, Math.min(window.innerHeight - 76, size.height + (south ? vertical : -vertical)));
    setFrame(constrain({
      x: east ? position.x : position.x + size.width - nextWidth,
      y: south ? position.y : position.y + size.height - nextHeight,
      width: nextWidth,
      height: nextHeight,
    }));
  };

  if (!open) return null;
  const hasStrokes = history.strokes > 0;
  const boardBackground = paper === "light" ? "#fbfbfa" : "#15171b";
  return (
    <section ref={sectionRef} role="dialog" aria-modal="false" aria-label="Floating whiteboard" aria-describedby="whiteboard-help" onPointerEnter={() => setEngaged(true)} onPointerLeave={() => setEngaged(false)} onFocusCapture={() => setEngaged(true)} onBlurCapture={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setEngaged(false); }} className={cn("fixed z-[95020] flex flex-col overflow-visible rounded-2xl border border-border p-1.5 shadow-[0_24px_80px_rgba(0,0,0,0.24)] backdrop-blur-xl transition-opacity duration-150", engaged ? "opacity-100" : "opacity-[0.45]")} style={{ left: position.x, top: position.y, width: size.width, maxWidth: "calc(100vw - 24px)", height: size.height, maxHeight: "calc(100dvh - 24px)", background: `color-mix(in srgb, var(--card) 95%, transparent)` }}>
      {(["left", "right", "top", "bottom"] as const).map((edge) => (
        <div key={edge} data-whiteboard-drag={edge} role="button" tabIndex={0} aria-roledescription="draggable" aria-label={`Move whiteboard from ${edge} edge`} className={cn("absolute z-10 cursor-grab touch-none select-none active:cursor-grabbing focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring", edge === "left" ? "inset-y-5 -left-1 w-3" : edge === "right" ? "inset-y-5 -right-1 w-3" : edge === "top" ? "inset-x-5 -top-1 h-3" : "inset-x-5 -bottom-1 h-3")} onKeyDown={onDragKeyDown} onPointerDown={onDragStart} onPointerMove={onDragMove} onPointerUp={onDragEnd} onPointerCancel={onDragEnd} onLostPointerCapture={onDragEnd} />
      ))}
      <div className="pointer-events-none absolute inset-x-2 top-2 z-20 flex justify-between">
        <div className="flex gap-0.5">
        <button type="button" onClick={undo} disabled={!hasStrokes} aria-label="Undo whiteboard stroke" className={cn(panelButton, "pointer-events-auto")}><ArrowUUpLeft size={16} weight="bold" /></button>
        <button type="button" onClick={redo} disabled={!history.redo} aria-label="Redo whiteboard stroke" className={cn(panelButton, "pointer-events-auto")}><ArrowUUpRight size={16} weight="bold" /></button>
        <button type="button" onClick={clear} disabled={!hasStrokes} aria-label="Clear whiteboard" title="Clear whiteboard" className={cn(panelButton, "pointer-events-auto text-foreground/45 hover:text-foreground")}><Trash size={15} weight="bold" /></button>
        <button type="button" onClick={() => setPaper((current) => current === "light" ? "dark" : "light")} aria-label={paper === "light" ? "Use dark whiteboard" : "Use light whiteboard"} aria-pressed={paper === "dark"} title={paper === "light" ? "Dark board" : "Light board"} className={cn(panelButton, "pointer-events-auto")}>{paper === "light" ? <Moon size={16} weight="bold" /> : <Sun size={16} weight="bold" />}</button>
        </div>
        <button type="button" onClick={onClose} aria-label="Close whiteboard" className={cn(panelButton, "pointer-events-auto")}><X size={16} weight="bold" /></button>
      </div>
      <span id="whiteboard-help" className="sr-only">Use the drawing controls in the dynamic toolbar. Scroll over the board to zoom. Drag any edge to move it and drag the corners to resize. The board stays clear of the toolbar.</span>
      <div ref={viewportRef} className="relative min-h-0 flex-1 overflow-auto rounded-xl" style={{ background: boardBackground }}>
        <canvas ref={canvasRef} onPointerDown={onDrawDown} onPointerMove={onDrawMove} onPointerUp={finishStroke} onPointerCancel={finishStroke} aria-label="Whiteboard drawing area" className={cn("block origin-top-left touch-none", drawing ? "cursor-crosshair" : "cursor-default")} style={{ background: boardBackground }} />
      </div>
      {(["nw", "ne", "sw", "se"] as ResizeDirection[]).map((direction) => (
        <div key={direction} role="separator" aria-label={`Resize whiteboard ${direction}`} tabIndex={0} onKeyDown={onResizeKeyDown(direction)} onPointerDown={onResizeStart(direction)} onPointerMove={onResizeMove} onPointerUp={onResizeEnd} onPointerCancel={onResizeEnd} onLostPointerCapture={onResizeEnd} className={cn("absolute z-10 h-6 w-6 touch-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring", direction.includes("n") ? "-top-1" : "-bottom-1", direction.includes("w") ? "-left-1 cursor-nwse-resize" : "-right-1 cursor-nesw-resize")} />
      ))}
    </section>
  );
}
