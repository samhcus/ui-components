import { Caveat, Instrument_Serif } from "next/font/google";
import { cn } from "@/lib/utils";

const chiFace = Caveat({ subsets: ["latin"], weight: "700", display: "swap" });
const wotoFace = Instrument_Serif({ subsets: ["latin"], weight: "400", style: "italic", display: "swap" });

function CatFace({ className }: { className?: string }) {
  return (
    <span aria-hidden className={cn("cat-name-icon cat-name-catfont", className)}>c</span>
  );
}

function CatI() {
  return (
    <span className="cat-name-letter cat-name-letter-i" aria-hidden>
      <span>i</span>
      <CatFace />
    </span>
  );
}

function CatO() {
  return (
    <span className="cat-name-letter cat-name-letter-o" aria-hidden>
      <span>o</span>
      <CatFace />
    </span>
  );
}

function WotoName({ short }: { short?: boolean }) {
  return (
    <>
      <span aria-hidden>W</span><CatO /><span aria-hidden>to</span>
      {!short && <><span aria-hidden>-w</span><CatO /><span aria-hidden>to</span></>}
    </>
  );
}

export function CatName({ cat, className }: { cat: "chi" | "woto"; className?: string }) {
  if (cat === "chi") {
    return (
      <span aria-label="Chi-chi" className={cn("cat-name-face cat-name-face-chi", chiFace.className, className)}>
        <span aria-hidden>Ch</span><CatI /><span aria-hidden>-ch</span><CatI />
      </span>
    );
  }

  return (
    <span aria-label="Woto-woto" className={cn("cat-name-face cat-name-face-woto", wotoFace.className, className)}>
      <WotoName />
    </span>
  );
}

export function CatPostTitle({ className }: { className?: string }) {
  return (
    <div className={cn("flex flex-wrap items-baseline gap-x-4 gap-y-2", className)} aria-label="Chi-chi and Woto">
      <CatName cat="chi" className="text-[clamp(3.1rem,10vw,5.5rem)]" />
      <span className="text-xl text-muted-foreground/55" aria-hidden>&amp;</span>
      <span aria-label="Woto" className={cn("cat-name-face cat-name-face-woto", wotoFace.className, "text-[clamp(3.1rem,10vw,5.5rem)]")}>
        <WotoName short />
      </span>
    </div>
  );
}
