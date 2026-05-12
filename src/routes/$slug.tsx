import { createFileRoute, notFound, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { Check, ArrowRight, Calendar, Clock } from "lucide-react";

type ComparisonRow = {
  provider: string;
  price?: string;
  best_for?: string;
  rating?: string;
};

async function fetchCampaign(slug: string) {
  const { data, error } = await supabase
    .from("campaigns")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export const Route = createFileRoute("/$slug")({
  loader: async ({ params }) => {
    const campaign = await fetchCampaign(params.slug);
    if (!campaign) throw notFound();
    return { campaign };
  },
  head: ({ loaderData }) => {
    const c = loaderData?.campaign;
    if (!c) return { meta: [] };
    const title = c.meta_title || `${c.headline} — Moneyme`;
    const description = c.seo_description || c.subheadline || "";
    const image = c.og_image_url || c.hero_image_url || undefined;
    const meta: Array<Record<string, string>> = [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
    ];
    if (image) {
      meta.push({ property: "og:image", content: image });
      meta.push({ name: "twitter:image", content: image });
    }
    return { meta };
  },
  component: CampaignPage,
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
        <p className="text-sm font-medium uppercase tracking-widest text-cyan">404</p>
        <h1 className="mt-3 font-serif text-5xl font-bold md:text-6xl">Article not found</h1>
        <p className="mt-4 max-w-md text-muted-foreground">
          We couldn't find this article. It may have moved or been retired.
        </p>
        <Link to="/" className="mt-8 inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-medium text-primary-foreground transition-all hover:shadow-[var(--shadow-glow)]">
          Back to home
        </Link>
      </div>
      <SiteFooter />
    </div>
  );
}

function CampaignPage() {
  const { slug } = Route.useParams();
  const initial = Route.useLoaderData().campaign;
  const { data } = useQuery({
    queryKey: ["campaign", slug],
    queryFn: () => fetchCampaign(slug),
    initialData: initial,
  });

  if (!data) return null;

  const rows = Array.isArray(data.comparison_rows) ? (data.comparison_rows as unknown as ComparisonRow[]) : [];
  const author = (data as any).author_name || "Moneyme Editorial";
  const readTime = (data as any).read_time || "6 min read";
  const published = (data as any).published_date || data.created_at;
  const blogHtml = (data as any).blog_content as string | null;

  const publishedFmt = published
    ? new Date(published).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" })
    : "";

  const topPick = rows[0];

  return (
    <div className="min-h-screen bg-background pb-24">
      <SiteHeader />

      {/* ARTICLE HEADER */}
      <article className="container mx-auto max-w-3xl px-4 pt-12 md:pt-20">
        <Link
          to="/"
          className="text-xs font-medium uppercase tracking-widest text-cyan hover:underline"
        >
          {data.category_name}
        </Link>
        <h1 className="mt-4 font-serif text-4xl font-bold leading-[1.1] tracking-tight md:text-6xl">
          {data.headline}
        </h1>
        {data.subheadline && (
          <p className="mt-6 font-serif text-xl leading-relaxed text-muted-foreground md:text-2xl">
            {data.subheadline}
          </p>
        )}

        <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 border-y border-border py-5 text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-secondary font-serif text-sm font-semibold text-foreground">
              {author.split(" ").map((n: string) => n[0]).slice(0, 2).join("")}
            </div>
            <span className="font-medium text-foreground">{author}</span>
          </div>
          {publishedFmt && (
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5" /> {publishedFmt}
            </span>
          )}
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5" /> {readTime}
          </span>
        </div>
      </article>

      {/* HERO IMAGE */}
      {data.hero_image_url && (
        <div className="container mx-auto max-w-4xl px-4 pt-10">
          <img
            src={data.hero_image_url}
            alt={data.headline}
            className="aspect-[16/9] w-full rounded-2xl object-cover shadow-[var(--shadow-elegant)]"
          />
        </div>
      )}

      {/* ARTICLE BODY */}
      <div className="container mx-auto max-w-3xl px-4 py-12 md:py-16">
        {blogHtml ? (
          <div
            className="prose-editorial"
            dangerouslySetInnerHTML={{ __html: blogHtml }}
          />
        ) : (
          <p className="text-muted-foreground">No article content yet.</p>
        )}
      </div>

      {/* FEATURED DEALS — comparison table */}
      {rows.length > 0 && (
        <section className="container mx-auto max-w-5xl px-4 pb-20">
          <div className="rounded-3xl border border-border bg-secondary/30 p-6 md:p-10">
            <p className="text-sm font-medium uppercase tracking-widest text-cyan">Featured deals</p>
            <h2 className="mt-2 font-serif text-3xl font-bold md:text-4xl">Top picks, side by side.</h2>
            <p className="mt-2 text-muted-foreground">
              Editor-vetted offers — evaluated on price, coverage, support, and reputation.
            </p>

            <div className="mt-8 overflow-hidden rounded-2xl border border-border bg-card">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-secondary/60 text-xs uppercase tracking-wider text-muted-foreground">
                    <tr>
                      <th className="px-6 py-4">Provider</th>
                      <th className="px-6 py-4">Starting Price</th>
                      <th className="px-6 py-4">Best For</th>
                      <th className="px-6 py-4">Verified</th>
                      <th className="px-6 py-4 text-right">Rating</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {rows.map((row, i) => (
                      <tr key={`${row.provider}-${i}`} className="transition-colors hover:bg-secondary/40">
                        <td className="px-6 py-5 font-serif text-lg font-semibold">{row.provider}</td>
                        <td className="px-6 py-5">{row.price ?? "—"}</td>
                        <td className="px-6 py-5 text-muted-foreground">{row.best_for ?? "—"}</td>
                        <td className="px-6 py-5"><Check className="h-5 w-5 text-cyan" /></td>
                        <td className="px-6 py-5 text-right font-medium">{row.rating ? `${row.rating} ★` : "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </section>
      )}

      <SiteFooter />

      {/* STICKY TOP RECOMMENDATION */}
      {data.primary_cta_link && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/90 backdrop-blur supports-[backdrop-filter]:bg-background/70">
          <div className="container mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3">
            <div className="min-w-0">
              <p className="text-[10px] font-medium uppercase tracking-widest text-cyan">Top recommendation</p>
              <p className="truncate text-sm font-semibold text-foreground">
                {topPick?.provider ? `${topPick.provider} — ${topPick.best_for ?? "Editor's pick"}` : `Best in ${data.category_name}`}
              </p>
            </div>
            <a
              href={data.primary_cta_link}
              target="_blank"
              rel="noopener noreferrer sponsored"
              className="group inline-flex shrink-0 items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-all hover:shadow-[var(--shadow-glow)]"
            >
              View deal
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
