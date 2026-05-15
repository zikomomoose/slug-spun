import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Logo } from "./Logo";

type NavCampaign = { slug: string; category_name: string; display_order: number };

export function SiteHeader() {
  const { data: campaigns } = useQuery({
    queryKey: ["nav-campaigns"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("campaigns")
        .select("slug, category_name, display_order")
        .order("display_order", { ascending: true });
      if (error) throw error;
      return (data ?? []) as NavCampaign[];
    },
    staleTime: 5 * 60 * 1000,
  });

  const items = campaigns ?? [];

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background">
      <div className="flex h-16 w-full items-center justify-between gap-4 px-4 sm:px-6 md:h-20 md:gap-8 md:px-8 lg:px-12 xl:px-16">
        <Link to="/" className="flex shrink-0 items-center gap-2">
          <Logo className="text-xl sm:text-2xl md:text-3xl" />
        </Link>
        <nav className="hidden flex-1 items-center justify-center gap-4 text-xs font-bold uppercase tracking-widest md:flex lg:gap-6 xl:gap-8">
          {items.map((c) => (
            <Link
              key={c.slug}
              to="/$slug"
              params={{ slug: c.slug }}
              className="whitespace-nowrap text-foreground transition-colors hover:text-primary"
            >
              {c.category_name}
            </Link>
          ))}
        </nav>
        <Link
          to="/"
          className="shrink-0 whitespace-nowrap bg-primary px-3 py-2 text-[11px] font-extrabold uppercase tracking-wider text-primary-foreground transition-all hover:opacity-90 sm:px-4 sm:text-xs"
        >
          Subscribe
        </Link>
      </div>
    </header>
  );
}
