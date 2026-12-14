import Link from "next/link";
import { brandConfig } from "@/lib/config/brand";
import { cn } from "@/lib/utils";

export function BrandLogo({
  href = "/",
  inverted = false,
  className,
}: {
  href?: string;
  inverted?: boolean;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn("inline-flex items-center gap-2 select-none", className)}
      aria-label={`${brandConfig.name} — Acting Drivers`}
    >
      <span
        className={cn(
          "inline-flex items-center overflow-hidden rounded-xl transition",
          inverted
            ? "bg-white px-2.5 py-1.5 shadow-sm ring-1 ring-amber-400/50"
            : "bg-white/95 px-1 py-0.5"
        )}
      >
        <img
          src="/images/drivarz-logo.png"
          alt={brandConfig.name}
          className="h-7 w-auto object-contain sm:h-8"
        />
      </span>
    </Link>
  );
}
