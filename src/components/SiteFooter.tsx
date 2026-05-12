import { Logo } from "./Logo";

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-background">
      <div className="container mx-auto flex flex-col items-center justify-between gap-4 px-4 py-10 md:flex-row">
        <Logo className="text-2xl" />
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          © {new Date().getFullYear()} Moneyme — Stories that stop you mid-scroll.
        </p>
      </div>
    </footer>
  );
}
