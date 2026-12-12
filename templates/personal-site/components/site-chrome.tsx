"use client";

import { Toolbar } from "@/components/toolbar";
import { MobileScale } from "@/components/mobile-scale";
import { LoadingScreen } from "@/components/loading-screen";
import { OverlayControls } from "@/components/overlay-controls";

/** The personal-site chrome owns the personal surface; the library has its own app. */
export function SiteChrome({ children }: { children: React.ReactNode }) {
  return <>
    <MobileScale /><Toolbar /><OverlayControls />
    <div id="mh-page">{children}</div>
    <LoadingScreen />
  </>;
}
