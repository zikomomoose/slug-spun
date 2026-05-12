import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { Search, Heart, Home, Shield, ShoppingBag, BadgeCheck, ArrowUpRight } from "lucide-react";
import { useState } from "react";

export const Route = createFileRoute("/")({
  component: Index,
  head: () => ({
    meta: [
      { title: "Moneyme — Precision Insights for Health & Wealth" },
      { name: "description", content: "Verified savings, expert comparisons and exclusive offers across health, insurance, home services and shopping." },
      { property: "og:title", content: "Moneyme — Precision Insights for Health & Wealth" },
      { property: "og:description", content: "Verified savings, expert comparisons and exclusive offers across health, insurance, home services and shopping." },
    ],
  }),
});



const VERTICAL_META: Record<string, { icon: any; image?: string; size: string; tag?: string }> = {
  health: {
    icon: Heart,
    image: "https://images.unsplash.com/photo-1505751172876-fa1923c5c528?w=1400&q=80",
    size: "md:col-span-2 md:row-span-2",
    tag: "Wellness",
  },
  insurance: {
    icon: Shield,
    size: "md:col-span-2",
    tag: "Verified",
  },
  home: {
    icon: Home,
    size: "md:col-span-2",
    tag: "Verified",
  },
  shopping: {
    icon: ShoppingBag,
    size: "md:col-span-2",
    tag: "Top Savings",
  },
};

function Index() {
  const [query, setQuery] = useState("");
  const { data: campaigns } = useQuery({
    queryKey: ["campaigns"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("campaigns")
        .select("slug, category_name, headline, subheadline, hero_image_url, partner_logos, author_name, read_time, published_date")
        .order("published_date", { ascending: false, nullsFirst: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  const filtered = (campaigns ?? [])
    .filter(
      (c) =>
        !query ||
        c.headline.toLowerCase().includes(query.toLowerCase()) ||
        c.category_name.toLowerCase().includes(query.toLowerCase()),
    )
    .slice(0, 5);

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />

      {/* HERO */}
      <section className="relative overflow-hidden bg-hero-gradient">
        <div className="container mx-auto px-4 pb-24 pt-20 md:pt-32">
          <div className="mx-auto max-w-4xl text-center animate-fade-up">
            <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card/60 px-3 py-1 text-xs font-medium text-muted-foreground backdrop-blur">
              <span className="h-1.5 w-1.5 rounded-full bg-cyan animate-pulse" />
              Trusted by 250k+ savvy consumers
            </span>
            <h1 className="mt-6 font-serif text-5xl font-bold leading-[1.05] tracking-tight text-foreground md:text-7xl">
              Precision Insights for{" "}
              <span className="text-gradient italic">Health & Wealth.</span>
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground md:text-xl">
              Editorial buyer's guides, side-by-side comparisons, and verified offers
              from the brands you already trust.
            </p>

            {/* Search bar */}
            <form
              onSubmit={(e) => e.preventDefault()}
              className="mx-auto mt-10 flex max-w-xl items-center gap-2 rounded-2xl border border-border bg-card p-2 shadow-[var(--shadow-elegant)]"
            >
              <Search className="ml-3 h-5 w-5 text-muted-foreground" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search verticals — health, insurance, home..."
                className="flex-1 bg-transparent px-2 py-3 text-sm outline-none placeholder:text-muted-foreground"
              />
              <button
                type="submit"
                className="rounded-xl bg-primary px-5 py-3 text-sm font-medium text-primary-foreground transition hover:opacity-90"
              >
                Search
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* BENTO BLOG GRID */}
      <section id="verticals" className="container mx-auto px-4 py-20">
        <div className="mb-12 flex items-end justify-between">
          <div>
            <p className="text-sm font-medium uppercase tracking-widest text-cyan">Latest articles</p>
            <h2 className="mt-2 font-serif text-4xl font-bold md:text-5xl">Editorial buyer's guides.</h2>
          </div>
        </div>

        <div className="grid auto-rows-[280px] grid-cols-1 gap-5 md:grid-cols-4">
          {filtered.map((c, idx) => {
            const meta = VERTICAL_META[c.slug] ?? {
              icon: BadgeCheck,
              size: idx === 0 ? "md:col-span-2 md:row-span-2" : "md:col-span-2",
              tag: c.category_name,
            };
            const heroImg = c.hero_image_url ?? meta.image;
            const isLarge = meta.size.includes("row-span-2");
            const author = (c as any).author_name ?? "Moneyme Editorial";
            const readTime = (c as any).read_time ?? "6 min read";

            return (
              <Link
                key={c.slug}
                to="/$slug"
                params={{ slug: c.slug }}
                className={`group relative isolate overflow-hidden rounded-2xl border border-border bg-card transition-all hover:-translate-y-1 hover:shadow-[var(--shadow-elegant)] ${meta.size}`}
              >
                {heroImg && (
                  <>
                    <img
                      src={heroImg}
                      alt={c.headline}
                      className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-black/10" />
                  </>
                )}
                <div className="relative flex h-full flex-col justify-between p-6 text-white">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-[10px] font-medium uppercase tracking-wider text-white backdrop-blur">
                      {c.category_name}
                    </span>
                    <ArrowUpRight className="h-5 w-5 text-white/80 transition-transform group-hover:rotate-45" />
                  </div>
                  <div>
                    <h3 className={`font-serif font-bold leading-tight ${isLarge ? "text-3xl md:text-4xl" : "text-2xl"}`}>
                      {c.headline}
                    </h3>
                    {isLarge && c.subheadline && (
                      <p className="mt-2 line-clamp-2 text-sm text-white/80">{c.subheadline}</p>
                    )}
                    <div className="mt-4 flex items-center gap-2 text-xs text-white/80">
                      <div className="flex h-6 w-6 items-center justify-center rounded-full bg-white/20 font-serif text-[10px] font-semibold">
                        {author.split(" ").map((n: string) => n[0]).slice(0, 2).join("")}
                      </div>
                      <span className="font-medium text-white">{author}</span>
                      <span className="text-white/50">·</span>
                      <span>{readTime}</span>
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* MARQUEE — pulled from campaigns.partner_logos */}
      {(() => {
        const allLogos = Array.from(
          new Set(
            (campaigns ?? []).flatMap((c) =>
              Array.isArray(c.partner_logos) ? (c.partner_logos as string[]) : [],
            ),
          ),
        );
        if (allLogos.length === 0) return null;
        return (
          <section className="border-y border-border bg-secondary/40 py-10">
            <p className="mb-6 text-center text-xs font-medium uppercase tracking-widest text-muted-foreground">
              Featuring offers from category leaders
            </p>
            <div className="relative overflow-hidden">
              <div className="flex w-max animate-marquee gap-16 px-8 grayscale opacity-60">
                {[...allLogos, ...allLogos].map((b, i) => (
                  <span key={i} className="font-serif text-2xl font-bold text-foreground whitespace-nowrap">
                    {b}
                  </span>
                ))}
              </div>
            </div>
          </section>
        );
      })()}

      <SiteFooter />
    </div>
  );
}
