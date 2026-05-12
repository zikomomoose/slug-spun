import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { Check, ArrowRight, Calendar, Clock } from "lucide-react";

export const PREVIEW_STORAGE_KEY = "moneyme_admin_preview";

type ComparisonRow = {
  provider: string;
  price?: string;
  best_for?: string;
  rating?: string;
};

export const Route = createFileRoute("/admin/preview")({
  component: PreviewPage,
});

function PreviewPage() {
  const [data, setData] = useState<any | null>(null);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(PREVIEW_STORAGE_KEY);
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
          <Link to="/admin" className="mt-6 inline-block text-cyan underline">Back to admin</Link>
        </div>
      </div>
    );
  }

  const rows: ComparisonRow[] = Array.isArray(data.comparison_rows)
    ? data.comparison_rows
    : (() => { try { return JSON.parse(data.comparison_rows ?? "[]"); } catch { return []; } })();
  const author = data.author_name || "Moneyme Editorial";
  const readTime = data.read_time || "6 min read";
  const published = data.published_date || new Date().toISOString();
  const publishedFmt = new Date(published).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });
  const topPick = rows[0];

  return (
    <div className="min-h-screen bg-background pb-24">
      <div className="sticky top-0 z-50 border-b border-amber-500/40 bg-amber-500/10 px-4 py-2 text-center text-xs font-medium text-amber-900 dark:text-amber-200">
        PREVIEW MODE — this article is not published. Changes auto-refresh from the admin editor.
      </div>
      <SiteHeader />

      <article className="container mx-auto max-w-3xl px-4 pt-12 md:pt-20">
        <span className="text-xs font-medium uppercase tracking-widest text-cyan">{data.category_name || "Uncategorized"}</span>
        <h1 className="mt-4 font-serif text-4xl font-bold leading-[1.1] tracking-tight md:text-6xl">
          {data.headline || "Untitled article"}
        </h1>
        {data.subheadline && (
          <p className="mt-6 font-serif text-xl leading-relaxed text-muted-foreground md:text-2xl">{data.subheadline}</p>
        )}

        <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 border-y border-border py-5 text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-secondary font-serif text-sm font-semibold text-foreground">
              {author.split(" ").map((n: string) => n[0]).slice(0, 2).join("")}
            </div>
            <span className="font-medium text-foreground">{author}</span>
          </div>
          <span className="inline-flex items-center gap-1.5"><Calendar className="h-3.5 w-3.5" /> {publishedFmt}</span>
          <span className="inline-flex items-center gap-1.5"><Clock className="h-3.5 w-3.5" /> {readTime}</span>
        </div>
      </article>

      {data.hero_image_url && (
        <div className="container mx-auto max-w-4xl px-4 pt-10">
          <img src={data.hero_image_url} alt={data.headline} className="aspect-[16/9] w-full rounded-2xl object-cover shadow-[var(--shadow-elegant)]" />
        </div>
      )}

      <div className="container mx-auto max-w-3xl px-4 py-12 md:py-16">
        {data.blog_content ? (
          <div className="prose-editorial" dangerouslySetInnerHTML={{ __html: data.blog_content }} />
        ) : (
          <p className="text-muted-foreground">No article body yet.</p>
        )}
      </div>

      {rows.length > 0 && (
        <section className="container mx-auto max-w-5xl px-4 pb-20">
          <div className="rounded-3xl border border-border bg-secondary/30 p-6 md:p-10">
            <p className="text-sm font-medium uppercase tracking-widest text-cyan">Featured deals</p>
            <h2 className="mt-2 font-serif text-3xl font-bold md:text-4xl">Top picks, side by side.</h2>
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
                      <tr key={i} className="transition-colors hover:bg-secondary/40">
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

      {data.primary_cta_link && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/90 backdrop-blur supports-[backdrop-filter]:bg-background/70">
          <div className="container mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3">
            <div className="min-w-0">
              <p className="text-[10px] font-medium uppercase tracking-widest text-cyan">Top recommendation</p>
              <p className="truncate text-sm font-semibold text-foreground">
                {topPick?.provider ? `${topPick.provider} — ${topPick.best_for ?? "Editor's pick"}` : `Best in ${data.category_name || "category"}`}
              </p>
            </div>
            <a href={data.primary_cta_link} target="_blank" rel="noopener noreferrer sponsored" className="group inline-flex shrink-0 items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-all hover:shadow-[var(--shadow-glow)]">
              View deal <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
