"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { notify } from "@/components/notification";
import { ArrowLeft, Plus, X, Download, Code, Share2, Shuffle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";
import {
  DEFAULT_GRADIENT,
  GRADIENT_PRESETS,
  GRADIENT_TYPES,
  gradientCSS,
  gradientCSSRule,
  gradientTailwind,
  buildGradientShareURL,
  exportGradientPNG,
  type GradientConfig,
  type GradientStop,
} from "@/lib/playground/gradient";

type Props = { initial?: GradientConfig };

const cloneCfg = (c: GradientConfig): GradientConfig => ({
  ...c,
  stops: c.stops.map((s) => ({ ...s })),
});

/** A random hex, varied enough to be useful as a "surprise me". */
function randomHex(seed: number): string {
  const h = (seed * 47) % 360;
  // HSL → hex at fixed sat/light for pleasant stops
  const s = 0.62, l = 0.55;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const col = l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(255 * col).toString(16).padStart(2, "0");
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

/**
 * The gradient toy, live: a big gradient stage on the left, a customize + export
 * panel on the right. Rendered full-page at /sandbox/gradient. No three.js — a
 * gradient is pure CSS + canvas.
 */
export default function GradientPlayground({ initial }: Props) {
  const [config, setConfig] = useState<GradientConfig>(
    initial ? cloneCfg(initial) : cloneCfg(DEFAULT_GRADIENT)
  );

  const css = gradientCSS(config);

  const set = useCallback(
    <K extends keyof GradientConfig>(key: K, value: GradientConfig[K]) =>
      setConfig((c) => ({ ...c, [key]: value })),
    []
  );

  const setStop = (i: number, patch: Partial<GradientStop>) =>
    setConfig((c) => ({
      ...c,
      stops: c.stops.map((s, idx) => (idx === i ? { ...s, ...patch } : s)),
    }));

  const addStop = () =>
    setConfig((c) => {
      if (c.stops.length >= 6) return c;
      const sorted = [...c.stops].sort((a, b) => a.pos - b.pos);
      // insert at the biggest gap
      let gapAt = 50, best = -1;
      for (let i = 0; i < sorted.length - 1; i++) {
        const gap = sorted[i + 1].pos - sorted[i].pos;
        if (gap > best) { best = gap; gapAt = Math.round((sorted[i].pos + sorted[i + 1].pos) / 2); }
      }
      return { ...c, stops: [...c.stops, { color: randomHex(c.stops.length + gapAt), pos: gapAt }] };
    });

  const removeStop = (i: number) =>
    setConfig((c) =>
      c.stops.length <= 2 ? c : { ...c, stops: c.stops.filter((_, idx) => idx !== i) }
    );

  const surprise = () =>
    setConfig((c) => ({
      type: c.type,
      angle: Math.round(Math.random() * 360),
      stops: [
        { color: randomHex(Math.floor(Math.random() * 360)), pos: 0 },
        { color: randomHex(Math.floor(Math.random() * 360) + 120), pos: 100 },
      ],
    }));

  const copy = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      notify.success(`${label} copied.`);
    } catch {
      notify.error("Couldn't copy to clipboard.");
    }
  };

  return (
    <div className="flex min-h-[560px] flex-col overflow-hidden rounded-3xl border border-border bg-background shadow-[0_24px_70px_rgba(0,0,0,0.12)] md:h-[calc(100svh-9rem)] md:flex-row">
      {/* Stage */}
      <div className="relative min-h-[340px] flex-1 overflow-hidden">
        <div aria-hidden className="absolute inset-0 transition-[background] duration-300" style={{ background: css }} />

        <Link
          href="/sandbox"
          className="absolute left-5 top-5 flex items-center gap-1.5 rounded-lg bg-black/25 py-1.5 pl-2 pr-3.5 text-[12.5px] font-medium text-white/90 backdrop-blur-md transition-[background-color,transform] duration-150 active:scale-[0.97] [@media(hover:hover)]:hover:bg-black/40 [&_svg]:h-3.5 [&_svg]:w-3.5"
        >
          <ArrowLeft /> All toys
        </Link>

        <div className="pointer-events-none absolute bottom-6 left-6 right-6 select-none">
          <code className="inline-block max-w-full overflow-x-auto rounded-lg bg-black/35 px-3 py-2 font-mono text-[11.5px] text-white/85 backdrop-blur-md">
            {gradientCSSRule(config)}
          </code>
        </div>
      </div>

      {/* Controls */}
      <aside className="relative flex w-full shrink-0 flex-col gap-6 overflow-y-auto border-t border-border bg-background p-6 md:w-[340px] md:border-l md:border-t-0">
        <div className="flex items-center justify-between">
          <span className="text-[13px] font-medium text-foreground">Gradient Studio</span>
          <button
            onClick={surprise}
            className="flex items-center gap-1 text-[12px] text-muted-foreground transition-colors hover:text-foreground [&_svg]:h-3.5 [&_svg]:w-3.5"
          >
            <Shuffle /> Surprise me
          </button>
        </div>

        <Field label="Type">
          <div className="grid grid-cols-3 gap-1.5">
            {GRADIENT_TYPES.map((t) => (
              <button
                key={t.value}
                type="button"
                onClick={() => set("type", t.value)}
                className={cn(
                  "rounded-lg border px-2 py-1.5 text-[11px] font-medium transition-colors",
                  config.type === t.value
                    ? "border-foreground/30 bg-muted text-foreground"
                    : "border-border text-muted-foreground hover:text-foreground"
                )}
              >
                {t.label}
              </button>
            ))}
          </div>
        </Field>

        {config.type !== "radial" && (
          <Field label={`Angle · ${config.angle}°`}>
            <Slider
              value={config.angle}
              min={0}
              max={360}
              step={1}
              onValueChange={(v) => set("angle", v)}
            />
          </Field>
        )}

        <Field label="Color stops">
          <div className="flex flex-col gap-2.5">
            {config.stops.map((stop, i) => (
              <div key={i} className="flex items-center gap-2.5">
                <label className="relative h-7 w-7 shrink-0 cursor-pointer overflow-hidden rounded-[3px] border border-black/10 dark:border-white/15" style={{ background: stop.color }}>
                  <input
                    type="color"
                    value={stop.color}
                    onChange={(e) => setStop(i, { color: e.target.value })}
                    className="absolute inset-0 cursor-pointer opacity-0"
                    aria-label={`Stop ${i + 1} color`}
                  />
                </label>
                <div className="flex-1">
                  <Slider
                    value={stop.pos}
                    min={0}
                    max={100}
                    step={1}
                    onValueChange={(v) => setStop(i, { pos: v })}
                  />
                </div>
                <span className="w-8 shrink-0 text-right font-mono text-[11px] tabular-nums text-muted-foreground">
                  {stop.pos}
                </span>
                <button
                  type="button"
                  onClick={() => removeStop(i)}
                  disabled={config.stops.length <= 2}
                  className="shrink-0 text-muted-foreground/60 transition-colors hover:text-foreground disabled:pointer-events-none disabled:opacity-30 [&_svg]:h-3.5 [&_svg]:w-3.5"
                  aria-label={`Remove stop ${i + 1}`}
                >
                  <X />
                </button>
              </div>
            ))}
          </div>
          {config.stops.length < 6 && (
            <button
              type="button"
              onClick={addStop}
              className="mt-2.5 flex items-center gap-1 text-[12px] text-muted-foreground transition-colors hover:text-foreground [&_svg]:h-3.5 [&_svg]:w-3.5"
            >
              <Plus /> Add stop
            </button>
          )}
        </Field>

        <Field label="Presets">
          <div className="grid grid-cols-3 gap-1.5">
            {GRADIENT_PRESETS.map((p) => (
              <button
                key={p.name}
                type="button"
                onClick={() => setConfig(cloneCfg(p.config))}
                className="group flex flex-col items-stretch gap-1 rounded-lg border border-border p-1 transition-colors hover:border-foreground/25"
              >
                <span className="h-8 rounded-md" style={{ background: gradientCSS(p.config) }} />
                <span className="text-[10.5px] text-muted-foreground group-hover:text-foreground">{p.name}</span>
              </button>
            ))}
          </div>
        </Field>

        <div className="mt-auto border-t border-border pt-5">
          <span className="text-[11px] font-medium text-muted-foreground">Export</span>
          <div className="mt-2.5 grid grid-cols-2 gap-1.5">
            <Button variant="outline" size="sm" onClick={() => copy(gradientCSSRule(config), "CSS")}>
              <Code /> CSS
            </Button>
            <Button variant="outline" size="sm" onClick={() => copy(gradientTailwind(config), "Tailwind class")}>
              <Code /> Tailwind
            </Button>
            <Button variant="outline" size="sm" onClick={() => exportGradientPNG(config)}>
              <Download /> PNG
            </Button>
            <Button variant="outline" size="sm" onClick={() => copy(buildGradientShareURL(config), "Shareable link")}>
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
      <label className="mb-1.5 block text-[12px] font-medium text-foreground">{label}</label>
      {children}
    </div>
  );
}
