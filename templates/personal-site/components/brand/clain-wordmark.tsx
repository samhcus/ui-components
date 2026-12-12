import { cn } from "@/lib/utils";

/** The Clain mark: a simple bald zombie head that stays legible at card scale. */
export function ClainLogo({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 64 64" className={cn("shrink-0", className)}>
      <path d="M17 25c0-10 6-16 15-16s15 6 15 16v15c0 8-6 14-15 14S17 48 17 40V25Z" fill="#a8df9b" stroke="#17372d" strokeWidth="3" strokeLinejoin="round" />
      <path d="M17 28c-5-3-8 0-7 5s4 6 8 4M47 28c5-3 8 0 7 5s-4 6-8 4" fill="#a8df9b" stroke="#17372d" strokeWidth="3" strokeLinecap="round" />
      <path d="M24 27c2-2 5-2 7 0M35 27c2-2 5-2 7 0" fill="none" stroke="#17372d" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="27" cy="32" r="3.5" fill="#fff4d1" stroke="#17372d" strokeWidth="2" />
      <circle cx="37" cy="32" r="3.5" fill="#fff4d1" stroke="#17372d" strokeWidth="2" />
      <circle cx="27" cy="32" r="1.2" fill="#17372d" /><circle cx="37" cy="32" r="1.2" fill="#17372d" />
      <path d="M30 38c2 1 3 1 5 0" fill="none" stroke="#17372d" strokeWidth="2" strokeLinecap="round" />
      <path d="M24 16l3 3M27 16l-3 3M39 45l3 3M42 45l-3 3" stroke="#e35e68" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

/** Clain's wordmark. It has no underline, subtitle, or enclosing badge. */
export function ClainWordmark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex select-none items-center font-[family-name:var(--font-nunito)] font-black leading-none tracking-[-0.075em] text-[#17372d] dark:text-[#e6ffe9]",
        className,
      )}
      aria-label="Clain"
    >
      Clain
    </span>
  );
}
