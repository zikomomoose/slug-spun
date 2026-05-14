import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { Check, ArrowRight, Calendar, Clock } from "lucide-react";

export const PREVIEW_STORAGE_KEY = "moneyme_admin_preview";

type ComparisonRow = { provider: string; price?: string; best_for?: string; rating?: string };

export const Route = createFileRoute("/admin/preview")({
  component: PreviewPage,
});

function PreviewPage() {
  const [data, setData] = useState<any | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(PREVIEW_STORAGE_KEY);
      if (raw) setData(JSON.parse(raw));
    } catch {}
    const handler = (e: StorageEvent) => {
      if (e.key === PREVIEW_STORAGE_KEY && e.newValue) {
        try { setData(JSON.parse(e.newValue)); } catch {}
      }
    };
    window.addEventListener("storage", handler);
    return () => window.removeEventListener("storage", handler);
  }, []);

  if (!data) {
    return (
      <div className="min-h-screen bg-background">
        <SiteHeader />
        <div className="container mx-auto max-w-xl px-4 py-24 text-center">
          <h1 className="font-serif text-3xl">No preview data</h1>
          <p className="mt-3 text-muted-foreground">Open this page from the admin editor by clicking "Preview".</p>
          <Link to="/admin" className="mt-6 inline-block underline">Back to admin</Link>
        </div>
      </div>
    );
  }

  const parent = data.parent || {};
  const rows: ComparisonRow[] = Array.isArray(parent.comparison_rows)
    ? parent.comparison_rows
    : (() => { try { return JSON.parse(parent.comparison_rows ?? "[]"); } catch { return []; } })();

  const author = data.author_name || "Moneyme Editorial";
  const readTime = data.read_time || "6 min read";
  const published = data.published_date || new Date().toISOString();
  const publishedFmt = new Date(published).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });
  const ctaLink = data.primary_cta_link || parent.primary_cta_link || null;
  const ctaLabel = data.cta_button_label || parent.cta_button_label || null;
  const topPick = rows[0];
  const ctaCopy = ctaLabel || (topPick?.provider ? `See Why ${topPick.provider} Is Trending Now` : "Join 250k Others Who Saved");

  return (
    <div className="min-h-screen bg-background pb-24">
      <div className="sticky top-0 z-50 border-b border-amber-500/40 bg-amber-500/10 px-4 py-2 text-center text-xs font-medium text-amber-900 dark:text-amber-200">
        PREVIEW MODE — this article is not published.
      </div>
      <SiteHeader />

      <article className="container mx-auto max-w-3xl px-4 pt-10 md:pt-16">
        <span className="upworthy-tag">{parent.category_name || data.category_slug || "Uncategorized"}</span>
        <h1 className="mt-5 font-display text-4xl font-black leading-[0.98] tracking-tight md:text-6xl lg:text-7xl">
          {data.headline || "Untitled article"}
        </h1>
        {data.subheadline && (
          <p className="mt-5 text-lg leading-relaxed text-muted-foreground md:text-xl">{data.subheadline}</p>
        )}

        <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-foreground text-[10px] font-extrabold text-background">
              {author.split(" ").map((n: string) => n[0]).slice(0, 2).join("")}
            </div>
            <span className="text-foreground">By {author}</span>
          </div>
          <span className="inline-flex items-center gap-1.5"><Calendar className="h-3.5 w-3.5" /> {publishedFmt}</span>
          <span className="inline-flex items-center gap-1.5"><Clock className="h-3.5 w-3.5" /> {readTime}</span>
        </div>
      </article>

      {data.hero_image_url && (
        <div className="container mx-auto max-w-5xl px-4 pt-8 md:pt-12">
          <img src={data.hero_image_url} alt={data.headline} className="aspect-[16/10] w-full object-cover" />
        </div>
      )}

      <div className="px-4 py-12 md:py-16">
        {data.blog_content ? (
          <div className="prose-editorial" dangerouslySetInnerHTML={{
            __html: ctaLink ? data.blog_content.replaceAll('href="#cta"', `href="${ctaLink}" target="_blank" rel="noopener noreferrer sponsored"`) : data.blog_content,
          }} />
        ) : (
          <div className="prose-editorial"><p className="text-muted-foreground">No article body yet.</p></div>
        )}

        {ctaLink && (
          <div className="mx-auto mt-10 max-w-[700px]">
            <a href={ctaLink} target="_blank" rel="noopener noreferrer sponsored"
              className="block w-full border-[3px] border-foreground bg-primary px-6 py-5 text-center font-display text-lg font-extrabold uppercase tracking-wider text-primary-foreground shadow-[6px_6px_0_0_var(--color-foreground)]">
              {ctaCopy} →
            </a>
          </div>
        )}
      </div>

      {rows.length > 0 && (
        <section className="container mx-auto max-w-5xl px-4 pb-20">
          <div className="border-y-4 border-foreground py-3"><p className="upworthy-tag">Featured Deals</p></div>
          <h2 className="mt-6 font-display text-3xl font-black uppercase tracking-tight md:text-4xl">Top picks, side by side.</h2>
          <div className="mt-8 overflow-hidden border-2 border-foreground">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-foreground text-xs uppercase tracking-wider text-background">
                  <tr><th className="px-6 py-4">Provider</th><th className="px-6 py-4">Price</th><th className="px-6 py-4">Best For</th><th className="px-6 py-4">Verified</th><th className="px-6 py-4 text-right">Rating</th></tr>
                </thead>
                <tbody className="divide-y-2 divide-foreground/10">
                  {rows.map((row, i) => (
                    <tr key={i} className="bg-background hover:bg-secondary">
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

      <SiteFooter />

      {ctaLink && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t-2 border-foreground bg-background">
          <div className="container mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3">
            <div className="min-w-0">
              <p className="text-[10px] font-extrabold uppercase tracking-widest text-primary">Top recommendation</p>
              <p className="truncate text-sm font-bold">
                {topPick?.provider ? `${topPick.provider} — ${topPick.best_for ?? "Editor's pick"}` : `Best in ${parent.category_name || data.category_slug}`}
              </p>
            </div>
            <a href={ctaLink} target="_blank" rel="noopener noreferrer sponsored"
              className="group inline-flex shrink-0 items-center gap-2 border-2 border-foreground bg-primary px-5 py-2.5 text-xs font-extrabold uppercase tracking-wider text-primary-foreground hover:opacity-90">
              View deal <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
