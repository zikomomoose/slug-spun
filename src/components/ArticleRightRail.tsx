import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { LeadCaptureForm } from "@/components/LeadCaptureForm";
import { TrendingUp, Sparkles } from "lucide-react";

type Item = {
  id: string;
  article_slug: string;
  category_slug: string;
  headline: string;
  hero_image_url: string | null;
  read_time: string | null;
  display_order: number;
};

export function ArticleRightRail({
  currentArticleId,
  currentCategorySlug,
}: {
  currentArticleId: string;
  currentCategorySlug: string;
}) {
  const { data: trending, isLoading: trendingLoading } = useQuery({
    queryKey: ["rail-trending"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("articles")
        .select("id, article_slug, category_slug, headline, hero_image_url, read_time, display_order")
        .order("display_order", { ascending: false })
        .order("published_date", { ascending: false, nullsFirst: false })
        .limit(6);
      if (error) throw error;
      return (data ?? []) as Item[];
    },
    staleTime: 60_000,
  });

  const { data: related, isLoading: relatedLoading } = useQuery({
    queryKey: ["rail-related", currentCategorySlug, currentArticleId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("articles")
        .select("id, article_slug, category_slug, headline, hero_image_url, read_time, display_order")
        .eq("category_slug", currentCategorySlug)
        .neq("id", currentArticleId)
        .order("published_date", { ascending: false, nullsFirst: false })
        .limit(4);
      if (error) throw error;
      return (data ?? []) as Item[];
    },
    staleTime: 60_000,
  });

  const trendingList = (trending ?? []).filter((a) => a.id !== currentArticleId).slice(0, 5);
  const relatedList = (related ?? []).slice(0, 3);

  const content = (
    <div className="flex flex-col gap-8">
      {/* Trending */}
      <section className="border-2 border-foreground bg-background p-4 shadow-[4px_4px_0_0_var(--color-foreground)]">
        <div className="mb-3 flex items-center gap-2 border-b-2 border-foreground pb-2">
          <TrendingUp className="h-4 w-4" />
          <p className="text-[10px] font-extrabold uppercase tracking-widest">Trending Now</p>
        </div>
        <ol className="flex flex-col">
          {trendingLoading &&
            Array.from({ length: 5 }).map((_, i) => (
              <li key={i} className="flex items-start gap-3 border-b border-border py-3 last:border-b-0">
                <span className="font-display text-xl font-black leading-none text-muted-foreground/30">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="h-3 w-full animate-pulse rounded bg-muted" />
              </li>
            ))}
          {!trendingLoading &&
            trendingList.map((a, i) => (
              <li key={a.id} className="border-b border-border last:border-b-0">
                <Link
                  to="/$slug/$article"
                  params={{ slug: a.category_slug, article: a.article_slug }}
                  className="group flex items-start gap-3 py-3"
                >
                  <span className="font-display text-xl font-black leading-none text-primary">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="text-sm font-bold leading-snug text-foreground transition-colors group-hover:text-primary line-clamp-3">
                    {a.headline}
                  </span>
                </Link>
              </li>
            ))}
          {!trendingLoading && trendingList.length === 0 && (
            <li className="py-3 text-xs text-muted-foreground">No trending stories yet — check back soon.</li>
          )}
        </ol>
      </section>

      {/* Related */}
      <section className="border-2 border-foreground bg-background p-4 shadow-[4px_4px_0_0_var(--color-foreground)]">
        <div className="mb-3 flex items-center gap-2 border-b-2 border-foreground pb-2">
          <Sparkles className="h-4 w-4" />
          <p className="text-[10px] font-extrabold uppercase tracking-widest">More Like This</p>
        </div>
        {relatedLoading ? (
          <ul className="flex flex-col gap-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <li key={i} className="grid grid-cols-[64px_1fr] gap-3">
                <div className="aspect-square w-16 animate-pulse bg-muted" />
                <div className="flex flex-col gap-2">
                  <span className="h-3 w-full animate-pulse rounded bg-muted" />
                  <span className="h-3 w-4/5 animate-pulse rounded bg-muted" />
                </div>
              </li>
            ))}
          </ul>
        ) : relatedList.length > 0 ? (
          <ul className="flex flex-col gap-3">
            {relatedList.map((a) => (
              <li key={a.id}>
                <Link
                  to="/$slug/$article"
                  params={{ slug: a.category_slug, article: a.article_slug }}
                  className="group grid grid-cols-[64px_1fr] gap-3"
                >
                  {a.hero_image_url ? (
                    <img
                      src={a.hero_image_url}
                      alt={a.headline}
                      className="aspect-square w-16 object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <div className="aspect-square w-16 bg-secondary" />
                  )}
                  <span className="text-xs font-bold leading-snug text-foreground transition-colors group-hover:text-primary line-clamp-3">
                    {a.headline}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-muted-foreground">No related stories in this category yet.</p>
        )}
      </section>

      {/* Newsletter */}
      <section className="border-2 border-foreground bg-secondary p-4 shadow-[4px_4px_0_0_var(--color-foreground)]">
        <p className="text-[10px] font-extrabold uppercase tracking-widest text-primary">The Daily Drop</p>
        <h3 className="mt-1 font-display text-xl font-black leading-tight">
          Stories worth your inbox.
        </h3>
        <p className="mt-1 text-xs text-muted-foreground">
          One sharp story a day. No fluff.
        </p>
        <div className="mt-3">
          <LeadCaptureForm sourceSlug={currentCategorySlug} ctaLabel="Subscribe" />
        </div>
      </section>
    </div>
  );

  return (
    <>
      {/* Desktop: fixed right rail on xl+ */}
      <aside className="pointer-events-none fixed right-4 top-24 z-30 hidden w-[300px] xl:block">
        <div className="pointer-events-auto max-h-[calc(100vh-7rem)] overflow-y-auto pr-1">
          {content}
        </div>
      </aside>

      {/* Mobile/tablet: inline below content */}
      <div className="container mx-auto max-w-3xl px-4 pb-16 xl:hidden">
        {content}
      </div>
    </>
  );
}
