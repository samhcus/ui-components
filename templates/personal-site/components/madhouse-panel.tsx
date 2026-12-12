import { MadhouseKeychain } from "@/components/brand/madhouse-keychain";
import { MadhouseWordmark } from "@/components/brand/madhouse-wordmark";

/** The articulated keychain dangles behind the inflated signature, without a panel. */
export function MadhousePanel() {
  return (
    <div data-madhouse-panel className="site-effect-locked relative z-10 mx-auto h-[210px] w-full max-w-[330px] overflow-visible">
      <h3 className="pointer-events-none absolute inset-0 z-10">
        <MadhouseWordmark />
      </h3>
      <MadhouseKeychain />
    </div>
  );
}
