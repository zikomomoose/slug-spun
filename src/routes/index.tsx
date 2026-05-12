import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export const Route = createFileRoute("/")({
  component: Index,
  head: () => ({
    meta: [
      { title: "Moneyme — Stories That Stop You Mid-Scroll" },
      { name: "description", content: "Viral, human stories on health, money, travel, and the brands shaping how we live." },
      { property: "og:title", content: "Moneyme — Stories That Stop You Mid-Scroll" },
      { property: "og:description", content: "Viral, human stories on health, money, travel, and the brands shaping how we live." },
    ],
  }),
});

const TRENDING_TAGS = ["TRENDING", "VIRAL", "MUST READ", "EDITOR'S PICK", "BREAKING"] as const;

function Index() {
  const { data: campaigns } = useQuery({
    queryKey: ["campaigns"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("campaigns")
        .select("slug, category_name, headline, subheadline, hero_image_url, author_name, read_time, published_date")
        .order("display_order", { ascending: false })
        .order("published_date", { ascending: false, nullsFirst: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  const list = (campaigns ?? []).slice(0, 8);
  const featured = list[0];
  const rest = list.slice(1);

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />

      {/* HERO STRIP */}
      <section className="border-b border-border">
        <div className="container mx-auto px-4 py-10 md:py-14">
          <p className="upworthy-tag mb-5">The Daily Drop</p>
          <h1 className="font-display text-4xl font-black leading-[0.95] tracking-tight text-foreground md:text-7xl">
            Stories that stop<br />you mid&#8209;scroll.
          </h1>
          <p className="mt-5 max-w-2xl text-base text-muted-foreground md:text-lg">
            Real people, sharp takes, and the deals worth knowing about. No fluff. No filler.
          </p>
        </div>
      </section>

      {/* FEATURED HERO ARTICLE */}
      {featured && (
        <section className="border-b border-border">
          <Link
            to="/$slug"
            params={{ slug: featured.slug }}
            className="container mx-auto grid gap-6 px-4 py-12 md:grid-cols-12 md:gap-10 md:py-20"
          >
            {featured.hero_image_url && (
              <div className="md:col-span-7">
                <img
                  src={featured.hero_image_url}
                  alt={featured.headline}
                  className="aspect-[4/3] w-full object-cover md:aspect-[5/4]"
                />
              </div>
            )}
            <div className="flex flex-col justify-center md:col-span-5">
              <span className="upworthy-tag mb-4 self-start">{TRENDING_TAGS[0]} · {featured.category_name}</span>
              <h2 className="font-display text-3xl font-black leading-[1.05] tracking-tight text-foreground md:text-5xl">
                {featured.headline}
              </h2>
              {featured.subheadline && (
                <p className="mt-4 text-base text-muted-foreground md:text-lg">{featured.subheadline}</p>
              )}
              <p className="mt-5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {featured.author_name || "Moneyme Editorial"} · {featured.read_time || "6 min read"}
              </p>
            </div>
          </Link>
        </section>
      )}

      {/* VERTICAL FEED */}
      <section className="container mx-auto max-w-3xl px-4 py-16 md:py-24">
        <div className="mb-10 flex items-baseline justify-between border-b-2 border-foreground pb-3">
          <h2 className="font-display text-2xl font-black uppercase tracking-tight md:text-3xl">More Stories</h2>
          <span className="text-xs font-bold uppercase tracking-widest text-muted-foreground">{rest.length} articles</span>
        </div>

        <div className="flex flex-col">
          {rest.map((c, idx) => {
            const tag = TRENDING_TAGS[(idx + 1) % TRENDING_TAGS.length];
            return (
              <Link
                key={c.slug}
                to="/$slug"
                params={{ slug: c.slug }}
                className="group grid gap-5 border-b border-border py-8 first:pt-0 last:border-b-0 md:grid-cols-[1fr_240px] md:gap-8 md:py-10"
              >
                <div className="flex flex-col">
                  <div className="mb-3 flex items-center gap-3">
                    <span className="upworthy-tag">{tag}</span>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                      {c.category_name}
                    </span>
                  </div>
                  <h3 className="font-display text-2xl font-black leading-[1.1] tracking-tight text-foreground transition-colors group-hover:text-primary md:text-3xl">
                    {c.headline}
                  </h3>
                  {c.subheadline && (
                    <p className="mt-3 line-clamp-2 text-base text-muted-foreground">{c.subheadline}</p>
                  )}
                  <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    {c.author_name || "Moneyme Editorial"} · {c.read_time || "6 min read"}
                  </p>
                </div>
                {c.hero_image_url && (
                  <div className="row-start-1 md:row-auto">
                    <img
                      src={c.hero_image_url}
                      alt={c.headline}
                      className="aspect-[4/3] w-full object-cover transition-transform duration-500 group-hover:scale-[1.02] md:aspect-square"
                    />
                  </div>
                )}
              </Link>
            );
          })}
          {rest.length === 0 && (
            <p className="py-16 text-center text-muted-foreground">No more stories yet — check back soon.</p>
          )}
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
