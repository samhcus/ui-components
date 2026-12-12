import Image from "next/image";
import { cn } from "@/lib/utils";

/** The lettering pairs with the live keychain emblem; no duplicate logo. */
export function MadhouseWordmark({ className }: { className?: string }) {
  return (
    <span
      role="img"
      aria-label="Mad House"
      className={cn("relative block h-[210px] w-[330px] select-none", className)}
    >
      {/* Position the painted contours, preserving the generated transparent source. */}
      <Image
        data-madhouse-lettering
        src="/brand/madhouse-balloon-wordmark-v1.png"
        alt=""
        aria-hidden="true"
        width={1942}
        height={809}
        sizes="236px"
        className="pointer-events-none absolute left-[94px] top-[94px] z-20 h-auto w-[236px] max-w-none object-contain drop-shadow-[0_3px_2px_rgb(0_0_0/0.16)]"
      />
    </span>
  );
}
