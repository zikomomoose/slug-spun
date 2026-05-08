import { Link } from "@tanstack/react-router";
import { Logo } from "./Logo";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 glass">
      <div className="container mx-auto flex h-20 items-center justify-between px-4">
        <Link to="/" className="flex items-center gap-2">
          <Logo className="text-3xl md:text-4xl" />
        </Link>
        <nav className="hidden items-center gap-8 text-sm font-medium md:flex">
          <Link to="/$slug" params={{ slug: "health" }} className="text-muted-foreground transition-colors hover:text-foreground">Health</Link>
          <Link to="/$slug" params={{ slug: "insurance" }} className="text-muted-foreground transition-colors hover:text-foreground">Insurance</Link>
          <a href="#verticals" className="text-muted-foreground transition-colors hover:text-foreground">Verticals</a>
        </nav>
        <a
          href="#verticals"
          className="rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-all hover:shadow-[var(--shadow-glow)]"
        >
          Explore
        </a>
      </div>
    </header>
  );
}
