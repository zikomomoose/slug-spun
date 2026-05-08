import { Logo } from "./Logo";

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-background">
      <div className="container mx-auto flex flex-col items-center justify-between gap-4 px-4 py-10 md:flex-row">
        <Logo className="text-2xl" />
        <p className="text-xs text-muted-foreground">
          © {new Date().getFullYear()} Moneyme.ink — Precision insights for health & wealth.
        </p>
      </div>
    </footer>
  );
}
