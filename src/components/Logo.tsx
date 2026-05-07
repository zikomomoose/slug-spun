import logo from "@/assets/moneyme-logo.png";

export function Logo({ className = "h-8" }: { className?: string }) {
  return <img src={logo} alt="Moneyme.ink" className={className} />;
}
