import logoMark from "@/assets/moneyme-logo.png";
import { useSiteSettings } from "@/hooks/use-site-settings";

export function Logo({ className = "" }: { className?: string }) {
  const { data } = useSiteSettings();
  const markSrc = data?.logo_url || logoMark;
  const brand = data?.brand_name || "Moneyme";

  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <img
        src={markSrc}
        alt={brand}
        className="h-11 w-11 md:h-12 md:w-12 rounded-lg bg-white object-contain p-1 shadow-sm"
      />
      <span className="font-serif font-bold tracking-tight leading-none text-foreground text-2xl md:text-3xl">
        {brand}
      </span>
    </span>
  );
}
