"use client";

import * as THREE from "three";
import Link from "next/link";
import { useCallback, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { notify } from "@/components/notification";
import { ArrowLeft, Upload, Download, Box, Code, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import {
  ACCENTS,
  DEFAULT_CONFIG,
  PATTERNS,
  type BadgeConfig,
  type PlaygroundKind,
} from "@/lib/playground/config";
import {
  buildEmbedCode,
  buildShareURL,
  exportGLB,
  exportPNG,
} from "@/lib/playground/exports";
import { getTool } from "@/lib/playground/tools";
import { SCENES } from "./scenes";

type Props = {
  kind: PlaygroundKind;
  initial?: BadgeConfig;
};

/**
 * A single toy, live: a 3D stage on the left, a customize + export panel on the
 * right. Rendered full-page at /sandbox/<kind>. Keyed by `kind` so each route
 * mounts with fresh state.
 */
export default function Playground({ kind, initial }: Props) {
  const tool = getTool(kind);
  const Scene = SCENES[kind];
  const [config, setConfig] = useState<BadgeConfig>(
    initial ?? DEFAULT_CONFIG[kind]
  );
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const exportObj = useRef<THREE.Object3D | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const set = useCallback(
    <K extends keyof BadgeConfig>(key: K, value: BadgeConfig[K]) =>
      setConfig((c) => ({ ...c, [key]: value })),
    []
  );

  const onPhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      notify.error("That doesn't look like an image.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => set("photo", reader.result as string);
    reader.readAsDataURL(file);
  };

  const doPNG = () => {
    if (canvasRef.current) exportPNG(canvasRef.current, kind);
  };
  const doGLB = async () => {
    if (!exportObj.current) return;
    try {
      await exportGLB(exportObj.current, kind);
    } catch {
      notify.error("Couldn't export the 3D model.");
    }
  };
  const doEmbed = async () => {
    await navigator.clipboard.writeText(buildEmbedCode(kind, config));
    notify.success("Embed code copied to clipboard.");
  };
  const doShare = async () => {
    await navigator.clipboard.writeText(buildShareURL(kind, config));
    notify.success("Shareable link copied.");
  };

  return (
    <div className="flex min-h-[560px] flex-col overflow-hidden rounded-3xl border border-border bg-background shadow-[0_24px_70px_rgba(0,0,0,0.12)] md:h-[calc(100svh-11rem)] md:flex-row">
      {/* Stage */}
      <div className="relative min-h-[340px] flex-1 overflow-hidden bg-[radial-gradient(ellipse_at_50%_30%,#141416_0%,#0a0a0b_70%)]">
        <Canvas
          shadows
          dpr={[1, 2]}
          gl={{ preserveDrawingBuffer: true, antialias: true }}
          camera={tool?.camera ?? { position: [0, 0, 10], fov: 24 }}
          onCreated={({ gl }) => {
            canvasRef.current = gl.domElement;
          }}
        >
          <Scene config={config} onExportRef={(o) => (exportObj.current = o)} />
        </Canvas>

        <Link
          href="/sandbox"
          className="absolute left-5 top-5 flex items-center gap-1.5 rounded-lg bg-white/10 py-1.5 pl-2 pr-3.5 text-[12.5px] font-medium text-white/85 backdrop-blur-md transition-[background-color,transform] duration-150 active:scale-[0.97] [@media(hover:hover)]:hover:bg-white/20 [&_svg]:h-3.5 [&_svg]:w-3.5"
        >
          <ArrowLeft /> All toys
        </Link>

        <div className="pointer-events-none absolute bottom-6 left-6 select-none">
          <h2 className="text-lg font-semibold tracking-tight text-white">
            {tool?.name ?? "Sandbox"}
          </h2>
          <p className="mt-0.5 text-[13px] text-white/45">{tool?.hint}</p>
        </div>
      </div>

      {/* Controls */}
      <aside className="relative flex w-full shrink-0 flex-col gap-6 overflow-y-auto border-t border-border bg-background p-6 md:w-[320px] md:border-l md:border-t-0">
        <span className="hidden text-[13px] font-medium text-foreground md:block">
          Customize
        </span>

        <Field label="Name">
          <Input
            value={config.name}
            maxLength={40}
            onChange={(e) => set("name", e.target.value)}
            placeholder="Your name"
          />
        </Field>

        <Field label="Role">
          <Input
            value={config.role}
            maxLength={40}
            onChange={(e) => set("role", e.target.value)}
            placeholder="What you do"
          />
        </Field>

        <Field label="Accent">
          <div className="flex flex-wrap gap-2">
            {ACCENTS.map((c) => (
              <button
                key={c}
                type="button"
                aria-label={`Accent ${c}`}
                onClick={() => set("accent", c)}
                className={cn(
                  "h-7 w-7 rounded-[3px] border transition-transform hover:scale-110",
                  config.accent === c
                    ? "border-foreground ring-2 ring-foreground/20"
                    : "border-black/10 dark:border-white/15"
                )}
                style={{ background: c }}
              />
            ))}
          </div>
        </Field>

        <Field label="Pattern">
          <div className="grid grid-cols-4 gap-1.5">
            {PATTERNS.map((p) => (
              <button
                key={p.value}
                type="button"
                onClick={() => set("pattern", p.value)}
                className={cn(
                  "rounded-lg border px-2 py-1.5 text-[11px] font-medium transition-colors",
                  config.pattern === p.value
                    ? "border-foreground/30 bg-muted text-foreground"
                    : "border-border text-muted-foreground hover:text-foreground"
                )}
              >
                {p.label}
              </button>
            ))}
          </div>
        </Field>

        <Field label="Photo">
          <input ref={fileInput} type="file" accept="image/*" hidden onChange={onPhoto} />
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              className="flex-1"
              onClick={() => fileInput.current?.click()}
            >
              <Upload /> {config.photo ? "Replace" : "Upload"}
            </Button>
            {config.photo && (
              <Button variant="ghost" size="sm" onClick={() => set("photo", null)}>
                Remove
              </Button>
            )}
          </div>
          <p className="mt-1.5 text-[11px] text-muted-foreground/70">
            Stays in your browser. Never uploaded.
          </p>
        </Field>

        <div className="mt-auto border-t border-border pt-5">
          <span className="text-[11px] font-medium text-muted-foreground">Export</span>
          <div className="mt-2.5 grid grid-cols-2 gap-1.5">
            <Button variant="outline" size="sm" onClick={doPNG}>
              <Download /> PNG
            </Button>
            <Button variant="outline" size="sm" onClick={doGLB}>
              <Box /> 3D .glb
            </Button>
            <Button variant="outline" size="sm" onClick={doEmbed}>
              <Code /> Embed
            </Button>
            <Button variant="outline" size="sm" onClick={doShare}>
              <Share2 /> Share
            </Button>
          </div>
        </div>
      </aside>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="mb-1.5 block text-[12px] font-medium text-foreground">
        {label}
      </label>
      {children}
    </div>
  );
}
