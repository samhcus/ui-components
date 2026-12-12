import Image from "next/image";

/** A transparent Witgam composition with the wordmark as its dominant layer. */
export function WitgamPanel() {
  return (
    <div className="site-effect-locked relative h-[210px] w-full overflow-hidden md:h-full">
      <h3 className="sr-only">Witgam</h3>
      <Image
        src="/design/witgam-fox/witgam-head.png"
        alt="Witgam fox head mark"
        width={1024}
        height={1024}
        sizes="90px"
        unoptimized
        className="pointer-events-none absolute right-[2px] top-[74px] z-0 h-[88px] w-[88px] rotate-6 object-contain drop-shadow-[0_7px_7px_rgba(85,42,30,0.18)]"
      />
      <Image
        src="/design/witgam-fox/witgam-books.png"
        alt="Witgam fox reading on a stack of books"
        width={1024}
        height={1024}
        sizes="145px"
        unoptimized
        className="pointer-events-none absolute bottom-[-5px] left-[24px] z-[5] h-[142px] w-[142px] -rotate-3 object-contain drop-shadow-[0_10px_8px_rgba(85,42,30,0.22)]"
      />
      <Image
        src="/design/witgam-fox/witgam-desk.png"
        alt="Witgam fox working at a desk"
        width={1024}
        height={1024}
        sizes="190px"
        unoptimized
        className="pointer-events-none absolute bottom-[-5px] right-[-2px] z-[4] h-[148px] w-[190px] rotate-2 object-contain drop-shadow-[0_10px_8px_rgba(85,42,30,0.22)]"
      />
      <Image
        src="/design/witgam-fox/witgam-title.png"
        alt="Witgam fox wordmark and mascot"
        width={1536}
        height={1024}
        sizes="330px"
        unoptimized
        className="pointer-events-none absolute left-1/2 top-[-42px] z-10 h-[174px] w-[390px] -translate-x-1/2 object-cover object-[center_52%] drop-shadow-[0_9px_10px_rgba(85,42,30,0.2)]"
      />
    </div>
  );
}
