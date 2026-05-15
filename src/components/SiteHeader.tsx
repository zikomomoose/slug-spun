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
      <div className="flex h-16 w-full items-center justify-between px-4 md:h-20 md:px-8 lg:px-12">
        <Link to="/" className="flex items-center gap-2">
          <Logo className="text-2xl md:text-3xl" />
        </Link>
        <nav className="hidden items-center gap-6 text-xs font-bold uppercase tracking-widest md:flex">
          {items.map((c) => (
            <Link
              key={c.slug}
              to="/$slug"
              params={{ slug: c.slug }}
              className="text-foreground transition-colors hover:text-primary"
            >
              {c.category_name}
            </Link>
          ))}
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
