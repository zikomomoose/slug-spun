import { createFileRoute, notFound, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { Check, ArrowRight, Calendar, Clock, Facebook, Twitter, MessageCircle, Link2 } from "lucide-react";
import { toast } from "sonner";
import { buildTrackedHref } from "@/lib/track-click";
import { enhanceArticleHtml } from "@/lib/html-seo";
import { ReadingProgress } from "@/components/ReadingProgress";
import { ArticleRightRail } from "@/components/ArticleRightRail";

type ComparisonRow = { provider: string; price?: string; best_for?: string; rating?: string };

async function fetchArticleAndCategory(category: string, articleSlug: string) {
  const [{ data: article, error: aErr }, { data: category_row, error: cErr }] = await Promise.all([
    supabase
      .from("articles")
      .select("*")
      .eq("category_slug", category)
      .eq("article_slug", articleSlug)
      .maybeSingle(),
    supabase.from("campaigns").select("*").eq("slug", category).maybeSingle(),
  ]);
  if (aErr) throw aErr;
  if (cErr) throw cErr;
  return { article, category: category_row };
}

export const Route = createFileRoute("/$slug/$article")({
  loader: async ({ params }) => {
    const data = await fetchArticleAndCategory(params.slug, params.article);
    if (!data.article || !data.category) throw notFound();
    return data;
  },
  head: ({ loaderData, params }) => {
    const a = loaderData?.article;
    const c = loaderData?.category;
    if (!a) return { meta: [] };
    const title = a.meta_title || `${a.headline} — Moneyme`;
    const description = a.seo_description || a.subheadline || c?.subheadline || "";
    const image = a.og_image_url || a.hero_image_url || c?.og_image_url || c?.hero_image_url || undefined;
    const url = `https://moneyme.ink/${params.slug}/${params.article}`;
    const meta: Array<Record<string, string>> = [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "article" },
      { property: "og:url", content: url },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
    ];
    if (image) {
      meta.push({ property: "og:image", content: image });
      meta.push({ name: "twitter:image", content: image });
    }
    const published = a.published_date || a.created_at;
    const articleLd = {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: a.headline,
      description,
      image: image ? [image] : undefined,
      datePublished: published,
      dateModified: a.updated_at || published,
      author: { "@type": "Person", name: a.author_name || "Moneyme Editorial" },
      publisher: {
        "@type": "Organization",
        name: "Moneyme",
        url: "https://moneyme.ink",
      },
      mainEntityOfPage: { "@type": "WebPage", "@id": url },
    };
    const breadcrumbLd = {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: "https://moneyme.ink/" },
        { "@type": "ListItem", position: 2, name: c?.category_name || params.slug, item: `https://moneyme.ink/${params.slug}` },
        { "@type": "ListItem", position: 3, name: a.headline, item: url },
      ],
    };
    return {
      meta,
      links: [
        { rel: "canonical", href: url },
        { rel: "alternate", hrefLang: "en", href: url },
        { rel: "alternate", hrefLang: "x-default", href: url },
      ],
      scripts: [
        { type: "application/ld+json", children: JSON.stringify(articleLd) },
        { type: "application/ld+json", children: JSON.stringify(breadcrumbLd) },
      ],
    };
  },
  component: ArticlePage,
  notFoundComponent: NotFoundPage,
  errorComponent: ({ error }) => (
    <div className="p-8 text-center text-destructive">{error.message}</div>
  ),
});

function NotFoundPage() {
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <div className="container mx-auto flex min-h-[60vh] flex-col items-center justify-center px-4 text-center">
        <p className="upworthy-tag">404</p>
        <h1 className="mt-4 font-display text-5xl font-black md:text-7xl">Story not found.</h1>
        <Link to="/" className="mt-8 inline-flex items-center gap-2 bg-primary px-6 py-3 text-sm font-extrabold uppercase tracking-wider text-primary-foreground transition-all hover:opacity-90">
          Back to home
        </Link>
      </div>
      <SiteFooter />
    </div>
  );
}

function ShareBar({ url, title }: { url: string; title: string }) {
  const enc = encodeURIComponent;
  const links = [
    { label: "WhatsApp", icon: MessageCircle, href: `https://wa.me/?text=${enc(title + " " + url)}` },
    { label: "Facebook", icon: Facebook, href: `https://www.facebook.com/sharer/sharer.php?u=${enc(url)}` },
    { label: "X", icon: Twitter, href: `https://twitter.com/intent/tweet?text=${enc(title)}&url=${enc(url)}` },
  ];
  const copy = async () => {
    try { await navigator.clipboard.writeText(url); toast.success("Link copied"); } catch { toast.error("Copy failed"); }
  };
  return (
    <>
      <aside className="pointer-events-none fixed left-4 top-1/2 z-30 hidden -translate-y-1/2 lg:block">
        <div className="pointer-events-auto flex flex-col gap-2 border-2 border-foreground bg-background p-2 shadow-[4px_4px_0_0_var(--color-foreground)]">
          <p className="px-1 pb-1 text-[9px] font-extrabold uppercase tracking-widest text-muted-foreground">Share</p>
          {links.map((l) => (
            <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer" aria-label={`Share on ${l.label}`}
              className="flex h-10 w-10 items-center justify-center bg-foreground text-background transition-colors hover:bg-primary">
              <l.icon className="h-5 w-5" />
            </a>
          ))}
          <button type="button" onClick={copy} aria-label="Copy link"
            className="flex h-10 w-10 items-center justify-center bg-secondary text-foreground transition-colors hover:bg-primary hover:text-primary-foreground">
            <Link2 className="h-5 w-5" />
          </button>
        </div>
      </aside>
      <div className="sticky top-16 z-30 border-y border-border bg-background lg:hidden">
        <div className="container mx-auto flex max-w-3xl items-center gap-2 px-4 py-2">
          <span className="text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground">Share</span>
          <div className="flex flex-1 items-center justify-end gap-2">
            {links.map((l) => (
              <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer" aria-label={`Share on ${l.label}`}
                className="flex h-9 w-9 items-center justify-center bg-foreground text-background transition-colors hover:bg-primary">
                <l.icon className="h-4 w-4" />
              </a>
            ))}
            <button type="button" onClick={copy} aria-label="Copy link"
              className="flex h-9 w-9 items-center justify-center bg-secondary text-foreground transition-colors hover:bg-primary hover:text-primary-foreground">
              <Link2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

function ArticlePage() {
  const { slug, article: articleSlug } = Route.useParams();
  const { article, category } = Route.useLoaderData();
  const [shareUrl, setShareUrl] = useState("");
  useEffect(() => { if (typeof window !== "undefined") setShareUrl(window.location.href); }, [slug, articleSlug]);

  const rows: ComparisonRow[] = Array.isArray(category?.comparison_rows)
    ? (category!.comparison_rows as unknown as ComparisonRow[])
    : [];

  const author = article!.author_name || "Moneyme Editorial";
  const readTime = article!.read_time || "6 min read";
  const published = article!.published_date || article!.created_at;
  const blogHtml = article!.blog_content as string | null;
  const ctaLink = article!.primary_cta_link || category?.primary_cta_link || null;
  const ctaLabel = article!.cta_button_label || category?.cta_button_label || null;

  const publishedFmt = published
    ? new Date(published).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" })
    : "";

  const topPick = rows[0];
  const fallbackCta = topPick?.provider ? `See Why ${topPick.provider} Is Trending Now` : "Join 250k Others Who Saved";
  const ctaCopy = ctaLabel || fallbackCta;

  return (
    <div className="min-h-screen bg-background pb-24">
      <ReadingProgress />
      <SiteHeader />
      <ShareBar url={shareUrl} title={article!.headline} />
      <ArticleRightRail currentArticleId={article!.id} currentCategorySlug={slug} />

      <div className="container mx-auto max-w-3xl px-4 pt-4">
        <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
          Affiliate disclosure: We may earn a commission from links on this page at no extra cost to you.
        </p>
      </div>

      <article className="container mx-auto max-w-3xl px-4 pt-6 md:pt-10">
        <Link to="/$slug" params={{ slug }} className="upworthy-tag">
          {category?.category_name || slug}
        </Link>
        <h1 className="mt-5 font-display text-4xl font-black leading-[0.98] tracking-tight text-foreground md:text-6xl lg:text-7xl">
          {article!.headline}
        </h1>
        {article!.subheadline && (
          <p className="mt-5 text-lg leading-relaxed text-muted-foreground md:text-xl">{article!.subheadline}</p>
        )}

        <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-foreground text-[10px] font-extrabold text-background">
              {author.split(" ").map((n: string) => n[0]).slice(0, 2).join("")}
            </div>
            <span className="text-foreground">By {author}</span>
          </div>
          {publishedFmt && (
            <span className="inline-flex items-center gap-1.5"><Calendar className="h-3.5 w-3.5" /> {publishedFmt}</span>
          )}
          <span className="inline-flex items-center gap-1.5"><Clock className="h-3.5 w-3.5" /> {readTime}</span>
        </div>
      </article>

      {article!.hero_image_url && (
        <div className="container mx-auto max-w-5xl px-4 pt-8 md:pt-12">
          <img
            src={article!.hero_image_url}
            alt={article!.headline}
            width={1600}
            height={1000}
            loading="eager"
            decoding="async"
            fetchPriority="high"
            className="aspect-[16/10] w-full object-cover"
          />
        </div>
      )}

      <div className="px-4 py-12 md:py-16">
        {blogHtml ? (
          <div className="prose-editorial" dangerouslySetInnerHTML={{
            __html: enhanceArticleHtml(
              ctaLink
                ? blogHtml.replaceAll(
                    'href="#cta"',
                    `href="${buildTrackedHref({ destination_url: ctaLink, category_slug: slug, article_slug: article!.article_slug, placement: "blog_inline", cta_label: ctaCopy })}" target="_blank" rel="noopener noreferrer sponsored"`,
                  )
                : blogHtml,
            ),
          }} />
        ) : (
          <div className="prose-editorial"><p className="text-muted-foreground">No article content yet.</p></div>
        )}

        {ctaLink && (
          <div className="mx-auto mt-10 max-w-[700px]">
            <a
              href={buildTrackedHref({
                destination_url: ctaLink,
                category_slug: slug,
                article_slug: article!.article_slug,
                cta_label: ctaCopy,
                placement: "article_primary",
              })}
              target="_blank"
              rel="noopener noreferrer sponsored"
              className="block w-full border-[3px] border-foreground bg-primary px-6 py-5 text-center font-display text-lg font-extrabold uppercase tracking-wider text-primary-foreground shadow-[6px_6px_0_0_var(--color-foreground)] transition-all hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[8px_8px_0_0_var(--color-foreground)]">
              {ctaCopy} →
            </a>
          </div>
        )}
      </div>

      {rows.length > 0 && (
        <section className="container mx-auto max-w-5xl px-4 pb-20">
          <div className="border-y-4 border-foreground py-3">
            <p className="upworthy-tag">Featured Deals</p>
          </div>
          <h2 className="mt-6 font-display text-3xl font-black uppercase tracking-tight md:text-4xl">Top picks, side by side.</h2>

          <div className="mt-8 overflow-hidden border-2 border-foreground">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-foreground text-xs uppercase tracking-wider text-background">
                  <tr>
                    <th className="px-6 py-4">Provider</th>
                    <th className="px-6 py-4">Price</th>
                    <th className="px-6 py-4">Best For</th>
                    <th className="px-6 py-4">Verified</th>
                    <th className="px-6 py-4 text-right">Rating</th>
                  </tr>
                </thead>
                <tbody className="divide-y-2 divide-foreground/10">
                  {rows.map((row, i) => (
                    <tr key={`${row.provider}-${i}`} className="bg-background transition-colors hover:bg-secondary">
                      <td className="px-6 py-5 font-display text-base font-extrabold">{row.provider}</td>
                      <td className="px-6 py-5">{row.price ?? "—"}</td>
                      <td className="px-6 py-5 text-muted-foreground">{row.best_for ?? "—"}</td>
                      <td className="px-6 py-5"><Check className="h-5 w-5 text-primary" /></td>
                      <td className="px-6 py-5 text-right font-bold">{row.rating ? `${row.rating} ★` : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      <section className="container mx-auto max-w-3xl px-4 pb-16">
        <div className="border-t-2 border-foreground pt-8">
          <p className="upworthy-tag">About the author</p>
          <div className="mt-4 flex items-start gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-foreground text-sm font-extrabold text-background">
              {author.split(" ").map((n: string) => n[0]).slice(0, 2).join("")}
            </div>
            <div>
              <p className="font-display text-lg font-extrabold text-foreground">{author}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {author} writes for Moneyme on {category?.category_name || "consumer finance"}, vetting offers and comparing providers so readers can choose with confidence.
              </p>
            </div>
          </div>
        </div>
      </section>

      <SiteFooter />

      {ctaLink && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t-2 border-foreground bg-background">
          <div className="container mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3">
            <div className="min-w-0">
              <p className="text-[10px] font-extrabold uppercase tracking-widest text-primary">Top recommendation</p>
              <p className="truncate text-sm font-bold text-foreground">
                {topPick?.provider ? `${topPick.provider} — ${topPick.best_for ?? "Editor's pick"}` : `Best in ${category?.category_name || slug}`}
              </p>
            </div>
            <a
              href={buildTrackedHref({
                destination_url: ctaLink,
                category_slug: slug,
                article_slug: article!.article_slug,
                cta_label: "View deal",
                placement: "sticky_footer",
              })}
              target="_blank"
              rel="noopener noreferrer sponsored"
              className="group inline-flex shrink-0 items-center gap-2 border-2 border-foreground bg-primary px-5 py-2.5 text-xs font-extrabold uppercase tracking-wider text-primary-foreground transition-all hover:opacity-90">
              View deal
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
