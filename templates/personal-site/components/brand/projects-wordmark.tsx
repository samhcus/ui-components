import { cn } from "@/lib/utils";

/** Stable section heading for the personal site's project collection. */
export function ProjectsWordmark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "site-effect-locked mh-geometry-lock inline-flex select-none font-[family-name:var(--font-inter-locked)] font-semibold leading-none tracking-[-0.03em] text-foreground",
        className,
      )}
      aria-label="Projects"
    >
      Projects
    </span>
  );
}
