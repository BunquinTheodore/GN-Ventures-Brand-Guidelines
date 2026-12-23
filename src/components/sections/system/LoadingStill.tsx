import { cn } from "@/lib/utils";
import { LogoImg } from "./shared";

/** The loading screen, held on its finished frame: the logo on black with the soft glow of its own edge. */
export default function LoadingStill({ className }: { readonly className?: string }) {
  return (
    <div className={cn("grid place-items-center bg-black", className)}>
      <LogoImg id="ventures-badge-svg" alt="" className="gn-lit w-1/3 max-w-40" sizes="160px" />
    </div>
  );
}
