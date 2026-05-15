import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { CATEGORY_OPTIONS } from "@/lib/categories";
import { TrendingUp, Tag } from "lucide-react";

type TrendingRow = {
  id: string;
  article_slug: string;
  category_slug: string;
  headline: string;
  hero_image_url: string | null;
};

export function LeftRail() {
  const { data: trending } = useQuery({
    queryKey: ["sidebar-trending"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("articles")
        .select("id, article_slug, category_slug, headline, hero_image_url")
        .order("display_order", { ascending: false })
        .order("published_date", { ascending: false, nullsFirst: false })
        .limit(4);
      if (error) throw error;
      return (data ?? []) as TrendingRow[];
    },
  });

  const items = trending ?? [];
  // 4 placeholders if no data yet so the slot doesn't collapse
  const slots = items.length > 0 ? items : Array.from({ length: 4 }).map((_, i) => null as TrendingRow | null);

  return (
    <aside className="space-y-8">
      <section className="border-2 border-foreground bg-background p-4 shadow-[4px_4px_0_0_var(--color-foreground)]">
        <div className="mb-3 flex items-center gap-2 border-b-2 border-foreground pb-2">
          <TrendingUp className="h-4 w-4" />
          <h3 className="font-display text-xs font-extrabold uppercase tracking-widest">Trending Now</h3>
        </div>
        <ul className="space-y-3">
          {slots.map((it, i) => (
            <li key={it?.id ?? `placeholder-${i}`}>
              {it ? (
                <Link
                  to="/$slug/$article"
                  params={{ slug: it.category_slug, article: it.article_slug }}
                  className="group flex gap-3"
                >
                  <div className="h-14 w-14 flex-shrink-0 overflow-hidden bg-muted">
                    {it.hero_image_url && (
                      <img
                        src={it.hero_image_url}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        width={56}
                        height={56}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    )}
                  </div>
                  <p className="line-clamp-3 text-xs font-bold leading-snug text-foreground transition-colors group-hover:text-primary">
                    {it.headline}
                  </p>
                </Link>
              ) : (
                <div className="flex gap-3">
                  <div className="h-14 w-14 flex-shrink-0 bg-muted" />
                  <div className="flex-1 space-y-1.5">
                    <div className="h-2 w-full bg-muted" />
                    <div className="h-2 w-3/4 bg-muted" />
                    <div className="h-2 w-1/2 bg-muted" />
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section className="border-2 border-foreground bg-background p-4 shadow-[4px_4px_0_0_var(--color-foreground)]">
        <div className="mb-3 flex items-center gap-2 border-b-2 border-foreground pb-2">
          <Tag className="h-4 w-4" />
          <h3 className="font-display text-xs font-extrabold uppercase tracking-widest">Quick Categories</h3>
        </div>
        <ul className="grid grid-cols-2 gap-1.5">
          {CATEGORY_OPTIONS.map((c) => (
            <li key={c.slug}>
              <Link
                to="/$slug"
                params={{ slug: c.slug }}
                className="block border border-border px-2 py-1.5 text-[11px] font-bold uppercase tracking-wider text-foreground transition-colors hover:border-foreground hover:bg-foreground hover:text-background"
              >
                {c.label}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </aside>
  );
}
