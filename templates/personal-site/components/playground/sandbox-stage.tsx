"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { decodeConfig, type BadgeConfig } from "@/lib/playground/config";
import { decodeGradient, type GradientConfig } from "@/lib/playground/gradient";
import { is3DTool } from "@/lib/playground/tools";

const Playground = dynamic(() => import("./playground"), { ssr: false });
const GradientPlayground = dynamic(() => import("./gradient-playground"), { ssr: false });

/**
 * The client half of a /sandbox/<tool> page. Decodes the toy's config from the
 * URL (share links round-trip through here) and dispatches to the right
 * experience: the 3D <Playground> for lanyard/ticket, <GradientPlayground> for
 * the 2D gradient toy. Config is read after mount so SSR stays window-free.
 */
export function SandboxStage({ toolId }: { toolId: string }) {
  const [ready, setReady] = useState(false);
  const [badge, setBadge] = useState<BadgeConfig | undefined>();
  const [gradient, setGradient] = useState<GradientConfig | undefined>();

  useEffect(() => {
    const search = window.location.search;
    if (is3DTool(toolId)) setBadge(decodeConfig(toolId, search));
    else if (toolId === "gradient") setGradient(decodeGradient(search));
    setReady(true);
  }, [toolId]);

  if (!ready) {
    return (
      <div className="min-h-[560px] animate-pulse rounded-3xl border border-border bg-card md:h-[calc(100svh-9rem)]" />
    );
  }

  if (is3DTool(toolId)) {
    return <Playground key={toolId} kind={toolId} initial={badge} />;
  }
  return <GradientPlayground initial={gradient} />;
}
