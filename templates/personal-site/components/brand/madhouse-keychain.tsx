"use client";

import { useId } from "react";
import { getImageProps } from "next/image";
import { useKeychainSwing } from "@/hooks/use-keychain-swing";

const { props: charmImage } = getImageProps({
  // The charm is painted at 84 SVG units, but the page can render the scene at
  // 2–3× device pixel ratio. Request a 4× source so the embedded SVG does not
  // upscale a tiny optimized bitmap and soften the black outline.
  src: "/brand/madhouse-balloon-logo-v2.png", alt: "", width: 336, height: 336,
});

type MetalProps = { steel: string };

/** A split ring stays outside every moving transform. */
export function Keyring({ steel, front = false }: MetalProps & { front?: boolean }) {
  if (front) return (
    <g data-keychain-ring-front>
      <path d="M60 77 A16 16 0 0 0 72 77" fill="none" stroke="#24272B" strokeWidth="4.5" />
      <path d="M60 77 A16 16 0 0 0 72 77" fill="none" stroke={`url(#${steel})`} strokeWidth="3.2" />
    </g>
  );
  return (
    <g data-keychain-ring>
      <circle cx="66" cy="62" r="16" fill="none" stroke="#202329" strokeWidth="4.5" />
      <circle cx="66" cy="62" r="16" fill="none" stroke={`url(#${steel})`} strokeWidth="3.2" />
      <circle cx="66" cy="62" r="14.8" fill="none" stroke="#F0F4F7" strokeWidth=".5" />
      <path d="M78.4 52.8 L80.2 54.5" stroke="#202329" strokeWidth="1.1" strokeLinecap="round" />
      <path d="M53 54 A16 16 0 0 1 72 47" fill="none" stroke="white" strokeOpacity=".85" strokeWidth=".65" strokeLinecap="round" />
    </g>
  );
}

/** Alternating wide and edge-on ovals make individual interlocking links. */
export function ChainLink({ steel, y, edgeOn = false }: MetalProps & { y: number; edgeOn?: boolean }) {
  const rx = edgeOn ? 1.6 : 2.8;
  return (
    <g data-keychain-link>
      <ellipse cx="66" cy={y} rx={rx} ry="4.8" fill="none" stroke="#252A30" strokeWidth="3.1" />
      <ellipse cx="66" cy={y} rx={rx} ry="4.8" fill="none" stroke={`url(#${steel})`} strokeWidth="2" />
      <path d={`M66 ${y - 4.8} C${66 - rx} ${y - 4.8} ${66 - rx} ${y + 2} 65.5 ${y + 4.5}`} fill="none" stroke="#F8FCFF" strokeOpacity=".9" strokeWidth=".6" strokeLinecap="round" />
      {/* A dark front return gives the next link somewhere to pass through. */}
      <path d={`M66 ${y + 4.8} Q${66 + rx} ${y + 4.2} ${66 + rx} ${y + 1.8}`} fill="none" stroke="#525C68" strokeWidth="1.1" strokeLinecap="round" />
    </g>
  );
}

/** The approved outlined logo is the charm face, attached through a metal bail. */
export function MadhouseCharm({ steel, instructions }: MetalProps & { instructions: string }) {
  return (
    <g data-keychain-segment="charm" data-pivot-x="66" data-pivot-y="102" className="madhouse-chain-motion madhouse-chain-charm">
      <g data-keychain-eyelet>
        <ellipse cx="66" cy="106" rx="3.2" ry="4.2" fill="none" stroke="#222830" strokeWidth="3.1" />
        <ellipse cx="66" cy="106" rx="3.2" ry="4.2" fill="none" stroke={`url(#${steel})`} strokeWidth="2" />
        <path d="M63.1 105 Q63 102 66 102" fill="none" stroke="white" strokeWidth=".7" strokeLinecap="round" />
        {/* Enter the opaque roof rim, rather than just touching its antialiased edge. */}
        <path data-keychain-neck d="M66 109 V118" fill="none" stroke="#242A31" strokeWidth="4.1" strokeLinecap="round" />
        <path d="M66 109 V118" fill="none" stroke={`url(#${steel})`} strokeWidth="2" strokeLinecap="round" />
      </g>
      <image
        data-madhouse-charm-image
        href={charmImage.src}
        x="24" y="108" width="84" height="84"
        preserveAspectRatio="xMidYMid meet"
      />
      {/* A native layout box is required for touch-action to prevent browser panning. */}
      <foreignObject x="27" y="108" width="78" height="82">
        <button data-keychain-handle data-keychain-grab-target type="button" aria-label="Swing Mad House keychain" aria-describedby={instructions} className="madhouse-keychain-handle" />
      </foreignObject>
      <rect className="madhouse-keychain-focus" x="24" y="107" width="84" height="86" rx="16" fill="none" stroke="#2684FF" strokeWidth="2" />
    </g>
  );
}

/** Shared coordinates and nested pivots keep all parts mechanically connected. */
export function MadhouseKeychain() {
  const id = useId().replace(/:/g, "");
  const steel = `madhouse-steel-${id}`;
  const ref = useKeychainSwing();
  const instructions = `madhouse-instructions-${id}`;
  return (
    <svg
      data-madhouse-keychain
      data-keychain-state="idle"
      data-angle-min="-26"
      data-angle-max="10"
      ref={ref}
      role="group"
      aria-label="Mad House enamel keychain"
      viewBox="0 0 330 210"
      width="330" height="210"
      className="pointer-events-none absolute inset-0 z-0 h-full w-full overflow-visible"
    >
      <desc id={instructions}>Drag the charm and release to swing. Use arrow keys to pull, Enter or Space to swing, and Home to rest.</desc>
      <defs>
        <linearGradient id={steel} x1="0" y1="0" x2=".9" y2="1">
          <stop offset="0" stopColor="#333B44" />
          <stop offset=".17" stopColor="#F8FBFF" />
          <stop offset=".34" stopColor="#8995A1" />
          <stop offset=".48" stopColor="#F5F8FB" />
          <stop offset=".6" stopColor="#4C5763" />
          <stop offset=".81" stopColor="#D6DEE6" />
          <stop offset="1" stopColor="#727D88" />
        </linearGradient>
      </defs>
      <Keyring steel={steel} />
      <g data-keychain-segment="upper" data-pivot-x="66" data-pivot-y="78" className="madhouse-chain-motion madhouse-chain-upper">
        <ChainLink steel={steel} y={83} />
        <g data-keychain-segment="middle" data-pivot-x="66" data-pivot-y="86" className="madhouse-chain-motion madhouse-chain-middle">
          <ChainLink steel={steel} y={91} edgeOn />
          <g data-keychain-segment="lower" data-pivot-x="66" data-pivot-y="94" className="madhouse-chain-motion madhouse-chain-lower">
            <ChainLink steel={steel} y={99} />
            <MadhouseCharm steel={steel} instructions={instructions} />
          </g>
        </g>
      </g>
      <Keyring steel={steel} front />
      <g data-keychain-anchor>
        <circle cx="66" cy="46" r="3.4" fill="#24272B" />
        <circle cx="66" cy="46" r="2.2" fill={`url(#${steel})`} />
        <path d="M65 45.2 L66.8 46.8" stroke="#353B43" strokeWidth=".7" strokeLinecap="round" />
      </g>
      <circle className="madhouse-keychain-focus" cx="66" cy="62" r="21.5" fill="none" stroke="#2684FF" strokeWidth="2" />
    </svg>
  );
}
