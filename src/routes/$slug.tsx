import { createFileRoute, notFound, Link, Outlet, useLocation } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

async function fetchCategoryAndArticles(slug: string) {
  const [{ data: category, error: cErr }, { data: articles, error: aErr }] = await Promise.all([
    supabase.from("campaigns").select("*").eq("slug", slug).maybeSingle(),
    supabase
      .from("articles")
      .select("id, article_slug, headline, subheadline, hero_image_url, author_name, read_time, published_date, display_order")
      .eq("category_slug", slug)
      .order("display_order", { ascending: false })
      .order("published_date", { ascending: false, nullsFirst: false }),
  ]);
  if (cErr) throw cErr;
  if (aErr) throw aErr;
  return { category, articles: articles ?? [] };
}

export const Route = createFileRoute("/$slug")({
  loader: async ({ params }) => {
    const data = await fetchCategoryAndArticles(params.slug);
    if (!data.category) throw notFound();
    return data;
  },
  head: ({ loaderData, params }) => {
    const c = loaderData?.category;
    if (!c) return { meta: [] };
    const title = c.meta_title || `${c.headline} — Moneyme`;
    const description = c.seo_description || c.subheadline || "";
    const image = c.og_image_url || c.hero_image_url || undefined;
    const url = `https://moneyme.ink/${params.slug}`;
    const meta: Array<Record<string, string>> = [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { property: "og:url", content: url },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
    ];
    if (image) {
      meta.push({ property: "og:image", content: image });
      meta.push({ name: "twitter:image", content: image });
    }
    return {
      meta,
      scripts: [{
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: "https://moneyme.ink/" },
            { "@type": "ListItem", position: 2, name: c.category_name, item: url },
          ],
        }).replace(/</g, "\\u003c"),
      }],
      links: [
        { rel: "canonical", href: url },
        { rel: "alternate", hrefLang: "en", href: url },
        { rel: "alternate", hrefLang: "x-default", href: url },
      ],
    };
  },
  component: CategoryHubPage,
  notFoundComponent: () => (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <div className="container mx-auto flex min-h-[60vh] flex-col items-center justify-center px-4 text-center">
        <p className="upworthy-tag">404</p>
        <h1 className="mt-4 font-display text-5xl font-black md:text-7xl">Category not found.</h1>
        <Link to="/" className="mt-8 inline-flex items-center gap-2 bg-primary px-6 py-3 text-sm font-extrabold uppercase tracking-wider text-primary-foreground transition-all hover:opacity-90">
          Back to home
        </Link>
      </div>
      <SiteFooter />
    </div>
  ),
  errorComponent: ({ error }) => (
    <div className="p-8 text-center text-destructive">
      {error instanceof Error ? error.message : "This category could not be loaded."}
    </div>
  ),
});

const TRENDING_TAGS = ["TRENDING", "VIRAL", "MUST READ", "EDITOR'S PICK", "BREAKING"] as const;

type ArticleRow = {
  id: string;
  article_slug: string;
  headline: string;
  subheadline: string | null;
  hero_image_url: string | null;
  author_name: string | null;
  read_time: string | null;
};

function CategoryHubPage() {
  const { slug } = Route.useParams();
  const location = useLocation();
  const { category, articles } = Route.useLoaderData();
  const pathParts = location.pathname.split("/").filter(Boolean);

  if (pathParts.length > 1) {
    return <Outlet />;
  }

  const list = (articles ?? []) as unknown as ArticleRow[];
  const featured = list[0];
  const rest = list.slice(1);

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <nav aria-label="Breadcrumb" className="container mx-auto px-4 pt-4 text-sm">
        <Link to="/">Home</Link>
        <span aria-hidden="true"> / </span>
        <span aria-current="page">{category?.category_name ?? slug}</span>
      </nav>

      {/* CATEGORY HERO */}
      <section className="border-b border-border">
        <div className="container mx-auto px-4 py-12 md:py-16">
          <p className="upworthy-tag mb-4">{category!.category_name}</p>
          <h1 className="font-display text-4xl font-black leading-[0.98] tracking-tight text-foreground md:text-6xl lg:text-7xl">
            {category!.headline}
          </h1>
          {category!.subheadline && (
            <p className="mt-5 max-w-3xl text-lg leading-relaxed text-muted-foreground md:text-xl">
              {category!.subheadline}
            </p>
          )}
          <p className="mt-6 text-xs font-bold uppercase tracking-widest text-muted-foreground">
            {articles.length} {articles.length === 1 ? "article" : "articles"} in this category
          </p>
        </div>
      </section>

      {articles.length === 0 ? (
        <div className="container mx-auto max-w-2xl px-4 py-24 text-center">
          <p className="text-lg text-muted-foreground">No articles published in this category yet — check back soon.</p>
        </div>
      ) : (
        <>
          {/* FEATURED ARTICLE */}
          {featured && (
            <section className="border-b border-border">
              <Link
                to="/$slug/$article"
                params={{ slug, article: featured.article_slug }}
                className="container mx-auto grid gap-6 px-4 py-12 md:grid-cols-12 md:gap-10 md:py-16"
              >
                {featured.hero_image_url && (
                  <div className="md:col-span-7">
                    <img src={featured.hero_image_url} alt={featured.headline}
                      className="aspect-[4/3] w-full object-cover md:aspect-[5/4]" />
                  </div>
                )}
                <div className="flex flex-col justify-center md:col-span-5">
                  <span className="upworthy-tag mb-4 self-start">{TRENDING_TAGS[0]}</span>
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

          {/* MORE IN THIS CATEGORY */}
          {rest.length > 0 && (
            <section className="container mx-auto max-w-3xl px-4 py-16 md:py-20">
              <div className="mb-10 flex items-baseline justify-between border-b-2 border-foreground pb-3">
                <h2 className="font-display text-2xl font-black uppercase tracking-tight md:text-3xl">More in {category!.category_name}</h2>
                <span className="text-xs font-bold uppercase tracking-widest text-muted-foreground">{rest.length} more</span>
              </div>
              <div className="flex flex-col">
                {rest.map((a, idx) => {
                  const tag = TRENDING_TAGS[(idx + 1) % TRENDING_TAGS.length];
                  return (
                    <Link
                      key={a.id}
                      to="/$slug/$article"
                      params={{ slug, article: a.article_slug }}
                      className="group grid gap-5 border-b border-border py-8 first:pt-0 last:border-b-0 md:grid-cols-[1fr_240px] md:gap-8 md:py-10"
                    >
                      <div className="flex flex-col">
                        <div className="mb-3 flex items-center gap-3">
                          <span className="upworthy-tag">{tag}</span>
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
                  );
                })}
              </div>
            </section>
          )}
        </>
      )}

      <SiteFooter />
    </div>
  );
}
