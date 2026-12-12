"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { Reveal } from "@/components/reveal";
import { SANDBOX_TOOLS, isToolId } from "@/lib/playground/tools";

/* ─── Entry-card preview art (light CSS, monochrome — matches the site) ──── */

const PREVIEW_ART: Record<string, React.JSX.Element> = {
  lanyard: (
    <div className="relative h-full overflow-hidden bg-[#0e0e10]">
      <div
        aria-hidden
        className="absolute inset-0"
        style={{ background: "radial-gradient(80% 60% at 50% 0%, rgba(255,255,255,0.10) 0%, transparent 60%)" }}
      />
      <span
        aria-hidden
        className="absolute left-1/2 top-0 h-20 w-[9px] -translate-x-1/2 rotate-[6deg] rounded-b bg-gradient-to-b from-[#e5e5e4] to-[#6b7280]"
      />
      <div className="relative flex h-full items-center justify-center pt-8">
        <div className="w-[116px] rotate-[3deg] rounded-xl border border-white/10 bg-[#F7F7F9] p-3 shadow-[0_20px_44px_rgba(0,0,0,0.5)]">
          <span className="block h-1.5 w-10 rounded-[3px] bg-[#111]" />
          <span className="mt-2.5 block h-12 w-full rounded bg-gradient-to-br from-[#111]/20 to-[#111]/5" />
          <span className="mt-2.5 block h-2 w-4/5 rounded-[3px] bg-[#111]/75" />
          <span className="mt-1.5 block h-1.5 w-1/2 rounded-[3px] bg-[#111]/30" />
        </div>
      </div>
    </div>
  ),
  ticket: (
    <div className="relative h-full overflow-hidden bg-[#0d0d0f]">
      <div
        aria-hidden
        className="absolute inset-0"
        style={{ background: "radial-gradient(70% 60% at 50% 40%, rgba(255,255,255,0.10) 0%, transparent 65%)" }}
      />
      <div className="relative flex h-full items-center justify-center">
        <div className="relative flex w-[232px] rotate-[-4deg] overflow-hidden rounded-xl border border-white/12 bg-[#1b1b1d] shadow-[0_18px_44px_rgba(0,0,0,0.5)]">
          <div className="flex-1 p-4">
            <span className="block h-2 w-full rounded-[3px]" style={{ background: "linear-gradient(115deg, #f5f5f4, #a1a1aa, #f5f5f4)" }} />
            <span className="mt-3 block h-3 w-3/4 rounded-[3px] bg-white/75" />
            <span className="mt-2 block h-1.5 w-1/2 rounded-[3px] bg-white/25" />
          </div>
          <div className="flex w-10 flex-col items-center justify-center gap-1 border-l border-dashed border-white/25 py-3">
            {[3, 1, 2, 1, 3, 2].map((w, i) => (
              <span key={i} className="block rounded-sm bg-white/55" style={{ width: `${w * 5}px`, height: "2.5px" }} />
            ))}
          </div>
          <span
            aria-hidden
            className="mh-glass-sheen pointer-events-none absolute inset-y-0 w-14 bg-white/20 blur-md animate-[mh-glass-sheen_3.6s_ease-in-out_infinite]"
          />
        </div>
      </div>
    </div>
  ),
  gradient: (
    <div className="relative h-full overflow-hidden">
      <div aria-hidden className="absolute inset-0" style={{ background: "linear-gradient(135deg, #111111 0%, #6b7280 100%)" }} />
      <div className="relative flex h-full items-center justify-center">
        <div className="flex gap-2">
          {["#111111", "#3f3f46", "#6b7280", "#a1a1aa", "#e5e5e4"].map((c) => (
            <span key={c} className="h-16 w-4 rounded-full border border-white/10" style={{ background: c }} />
          ))}
        </div>
      </div>
    </div>
  ),
};

/* ─── Picker ────────────────────────────────────────────────────────────── */

export function SandboxExperience() {
  const router = useRouter();

  // Back-compat: old share links /sandbox?tool=lanyard&… now live at /sandbox/lanyard.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const id = params.get("tool") ?? params.get("play");
    if (isToolId(id)) {
      params.delete("tool");
      params.delete("play");
      const qs = params.toString();
      router.replace(`/sandbox/${id}${qs ? `?${qs}` : ""}`);
    }
  }, [router]);

  return (
    <section className="mx-auto max-w-4xl px-6 pb-20 pt-[104px] max-md:px-4 max-md:pb-14 max-md:pt-16">
      <Reveal>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Sandbox</h1>
          <p className="mt-2 max-w-md text-[15px] leading-relaxed text-muted-foreground">
            A little arcade of toys. Make one yours: your name, photo, colors — then
            take it with you as an image, a 3D model, CSS, embed code, or a
            shareable link. More coming.
          </p>
        </div>
      </Reveal>

      <div className="mt-8 grid gap-4 md:grid-cols-2 max-md:grid-cols-1!">
        {SANDBOX_TOOLS.map((tool, i) => (
          <Reveal key={tool.id} index={i}>
            <Link
              href={`/sandbox/${tool.id}`}
              className="group relative flex w-full flex-col overflow-hidden rounded-3xl border border-border bg-card text-left transition-[border-color,transform] duration-200 active:scale-[0.99] [@media(hover:hover)]:hover:border-foreground/20"
            >
              <div className="h-56 overflow-hidden">
                {PREVIEW_ART[tool.id]}
              </div>
              <div className="p-5">
                <div className="flex items-center gap-2">
                  <h2 className="text-[15px] font-semibold tracking-tight text-foreground">
                    {tool.name}
                  </h2>
                  <span className="rounded-md bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                    {tool.surface === "3d" ? "3D" : "interactive"}
                  </span>
                </div>
                <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted-foreground">
                  {tool.tagline}
                </p>
                <span className="mt-4 inline-flex items-center gap-1 text-[13px] font-medium text-foreground">
                  Open
                  <ArrowRight
                    size={13}
                    className="transition-transform duration-150 group-hover:translate-x-0.5"
                  />
                </span>
              </div>
            </Link>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
