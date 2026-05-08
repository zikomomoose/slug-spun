import logoMark from "@/assets/moneyme-logo.png";
import { useSiteSettings } from "@/hooks/use-site-settings";

export function Logo({ className = "" }: { className?: string }) {
  const { data } = useSiteSettings();
  const markSrc = data?.logo_url || logoMark;
  const brand = data?.brand_name || "Moneyme";

  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <img
        src={markSrc}
        alt={brand}
        className="h-9 w-9 sm:h-10 sm:w-10 md:h-12 md:w-12 object-contain shrink-0"
        style={{ background: "transparent" }}
      />
      <span className="font-serif font-bold tracking-tight leading-none text-foreground text-2xl sm:text-3xl md:text-[2rem]">
        {brand}
      </span>
    </span>
  );
}
