import fallbackLogo from "@/assets/moneyme-logo.png";
import { useSiteSettings } from "@/hooks/use-site-settings";

export function Logo({ className = "h-8" }: { className?: string }) {
  const { data } = useSiteSettings();
  const src = data?.logo_url || fallbackLogo;
  const alt = data?.brand_name || "Moneyme.ink";
  return <img src={src} alt={alt} className={className} />;
}
