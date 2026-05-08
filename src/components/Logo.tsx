import { useSiteSettings } from "@/hooks/use-site-settings";

export function Logo({ className = "" }: { className?: string }) {
  const { data } = useSiteSettings();
  const logoUrl = data?.logo_url;
  const brand = data?.brand_name || "Moneyme.ink";

  if (logoUrl) {
    return <img src={logoUrl} alt={brand} className={className || "h-12 w-auto"} />;
  }

  // Text wordmark fallback — guaranteed visible, no white background
  return (
    <span
      className={`font-serif font-bold tracking-tight leading-none text-foreground ${className || "text-3xl md:text-4xl"}`}
    >
      Moneyme<span className="text-cyan">.</span>ink
    </span>
  );
}
