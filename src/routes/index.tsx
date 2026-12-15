import { createFileRoute, Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { AdSenseUnit } from "@/components/AdSenseUnit";

const faq = [
  {
    question: "What does Moneyme cover?",
    answer: "Moneyme publishes guides and comparisons on health, insurance, travel, shopping, and everyday money.",
  },
  {
    question: "Does Moneyme earn money from links?",
    answer: "Moneyme participates in affiliate programs and may earn a commission from some links.",
  },
];

export const Route = createFileRoute("/")({
  component: Index,
  loader: loadHomeArticles,
  head: () => ({
    links: [{ rel: "canonical", href: "https://moneyme.ink/" }],
    scripts: [{
      type: "application/ld+json",
      children: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: faq.map(({ question, answer }) => ({
          "@type": "Question",
          name: question,
          acceptedAnswer: { "@type": "Answer", text: answer },
        })),
      }),
    }],
    meta: [
      { title: "Moneyme — Stories That Stop You Mid-Scroll" },
      { name: "description", content: "Explore Moneyme’s guides and comparisons on health, insurance, travel, shopping, and everyday money." },
      { property: "og:title", content: "Moneyme — Stories That Stop You Mid-Scroll" },
      { property: "og:description", content: "Explore Moneyme’s guides and comparisons on health, insurance, travel, shopping, and everyday money." },
    ],
  }),
});

const TRENDING_TAGS = ["TRENDING", "VIRAL", "MUST READ", "EDITOR'S PICK", "BREAKING"] as const;

type Row = {
  id: string;
  article_slug: string;
  category_slug: string;
  headline: string;
  subheadline: string | null;
  hero_image_url: string | null;
  author_name: string | null;
  read_time: string | null;
  published_date: string | null;
  display_order: number;
  campaigns?: { category_name: string } | null;
};

async function loadHomeArticles() {
  const [aRes, cRes] = await Promise.all([
    supabase
      .from("articles")
      .select("id, article_slug, category_slug, headline, subheadline, hero_image_url, author_name, read_time, published_date, display_order")
      .order("display_order", { ascending: false })
      .order("published_date", { ascending: false, nullsFirst: false })
      .limit(8),
    supabase.from("campaigns").select("slug, category_name"),
  ]);
  if (aRes.error) throw aRes.error;
  if (cRes.error) throw cRes.error;
  const map = new Map((cRes.data ?? []).map((c) => [c.slug, c.category_name]));
  return ((aRes.data ?? []) as Row[]).map((a) => ({
    ...a,
    campaigns: map.has(a.category_slug) ? { category_name: map.get(a.category_slug)! } : null,
  }));
}

function Index() {
  const list = Route.useLoaderData();
  const featured = list[0];
  const rest = list.slice(1);

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />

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

      {featured && (
        <section className="border-b border-border">
          <Link
            to="/$slug/$article"
            params={{ slug: featured.category_slug, article: featured.article_slug }}
            className="container mx-auto grid gap-6 px-4 py-12 md:grid-cols-12 md:gap-10 md:py-20"
          >
            {featured.hero_image_url && (
              <div className="md:col-span-7">
                <img src={featured.hero_image_url} alt={featured.headline}
                  className="aspect-[4/3] w-full object-cover md:aspect-[5/4]" />
              </div>
            )}
            <div className="flex flex-col justify-center md:col-span-5">
              <span className="upworthy-tag mb-4 self-start">{TRENDING_TAGS[0]} · {featured.campaigns?.category_name ?? featured.category_slug}</span>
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

      <section className="mx-auto grid max-w-[1680px] grid-cols-1 gap-8 px-4 py-16 md:py-24 xl:grid-cols-[minmax(220px,1fr)_minmax(0,48rem)_minmax(220px,1fr)] xl:gap-10">
        <aside className="hidden min-w-0 xl:block">
          <div className="sticky top-24 w-full max-w-[300px] overflow-hidden">
            <p className="mb-3 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
              Advertisement
            </p>
            <AdSenseUnit slot="2640283428" />
          </div>
        </aside>

        <div className="mx-auto w-full max-w-3xl">
          <div className="mb-10 flex items-baseline justify-between border-b-2 border-foreground pb-3">
            <h2 className="font-display text-2xl font-black uppercase tracking-tight md:text-3xl">More Stories</h2>
            <span className="text-xs font-bold uppercase tracking-widest text-muted-foreground">{rest.length} articles</span>
          </div>

          <div className="flex flex-col">
            {rest.map((a, idx) => {
              const tag = TRENDING_TAGS[(idx + 1) % TRENDING_TAGS.length];
              const showMobileAd = idx === 1 || (idx > 1 && (idx - 1) % 3 === 0);
              return (
                <div key={a.id} className="contents">
                  <Link
                    to="/$slug/$article"
                    params={{ slug: a.category_slug, article: a.article_slug }}
                    className="group grid gap-5 border-b border-border py-8 first:pt-0 last:border-b-0 md:grid-cols-[1fr_240px] md:gap-8 md:py-10"
                  >
                    <div className="flex flex-col">
                      <div className="mb-3 flex items-center gap-3">
                        <span className="upworthy-tag">{tag}</span>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                          {a.campaigns?.category_name ?? a.category_slug}
                        </span>
                      </div>
                      <h3 className="font-display text-2xl font-black leading-[1.1] tracking-tight text-foreground transition-colors group-hover:text-primary md:text-3xl">
                        {a.headline}
                      </h3>
                      {a.subheadline && (
                        <p className="mt-3 line-clamp-2 text-base text-muted-foreground">{a.subheadline}</p>
                      )}
                      <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        {a.author_name || "Moneyme Editorial"} · {a.read_time || "6 min read"}
                      </p>
                    </div>
                    {a.hero_image_url && (
                      <div className="row-start-1 md:row-auto">
                        <img src={a.hero_image_url} alt={a.headline}
                          className="aspect-[4/3] w-full object-cover transition-transform duration-500 group-hover:scale-[1.02] md:aspect-square" />
                      </div>
                    )}
                  </Link>
                  {showMobileAd && (
                    <div className="border-b border-border py-8 lg:hidden">
                      <p className="mb-3 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                        Advertisement
                      </p>
                      <AdSenseUnit slot="6295245951" format="fluid" layoutKey="-6t+ed+2i-1n-4w" />
                    </div>
                  )}
                </div>
              );
            })}
            {rest.length === 0 && (
              <p className="py-16 text-center text-muted-foreground">No more stories yet — check back soon.</p>
            )}
          </div>
        </div>

        <aside className="hidden min-w-0 xl:block">
          <div className="sticky top-24 ml-auto w-full max-w-[300px] overflow-hidden">
            <p className="mb-3 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
              Advertisement
            </p>
            <AdSenseUnit slot="3074186246" style={{ width: "100%" }} />
          </div>
        </aside>
      </section>

      <section aria-labelledby="faq-heading" className="container mx-auto max-w-3xl px-4 py-10">
        <h2 id="faq-heading" className="mb-4 text-2xl font-bold">About Moneyme</h2>
        {faq.map(({ question, answer }) => (
          <div key={question} className="mb-4">
            <h3 className="font-semibold">{question}</h3>
            <p>{answer}</p>
          </div>
        ))}
      </section>
      <SiteFooter />
    </div>
  );
}
