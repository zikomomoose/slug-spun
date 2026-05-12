import { Link } from "@tanstack/react-router";
import { Logo } from "./Logo";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background">
      <div className="container mx-auto flex h-16 items-center justify-between px-4 md:h-20">
        <Link to="/" className="flex items-center gap-2">
          <Logo className="text-2xl md:text-3xl" />
        </Link>
        <nav className="hidden items-center gap-6 text-xs font-bold uppercase tracking-widest md:flex">
          <Link to="/$slug" params={{ slug: "trending" as any }} className="text-foreground transition-colors hover:text-primary">Trending</Link>
          <Link to="/$slug" params={{ slug: "health" }} className="text-foreground transition-colors hover:text-primary">Health</Link>
          <Link to="/$slug" params={{ slug: "finance" }} className="text-foreground transition-colors hover:text-primary">Finance</Link>
          <Link to="/$slug" params={{ slug: "travel" }} className="text-foreground transition-colors hover:text-primary">Travel</Link>
          <Link to="/$slug" params={{ slug: "tech" }} className="text-foreground transition-colors hover:text-primary">Tech</Link>
        </nav>
        <Link
          to="/"
          className="bg-primary px-4 py-2 text-xs font-extrabold uppercase tracking-wider text-primary-foreground transition-all hover:opacity-90"
        >
          Subscribe
        </Link>
      </div>
    </header>
  );
}
