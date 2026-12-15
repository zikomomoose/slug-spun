import { createFileRoute } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

const SITE_URL = "https://moneyme.ink";

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async () => {
        const [{ data: cats, error: cErr }, { data: arts, error: aErr }] = await Promise.all([
          supabase.from("campaigns").select("slug, updated_at"),
          supabase.from("articles").select("category_slug, article_slug, updated_at, published_date").is("deleted_at", null),
        ]);
        if (cErr || aErr) return new Response("Sitemap temporarily unavailable", { status: 503 });

        const urls: string[] = [
          `<url><loc>${SITE_URL}/</loc><changefreq>daily</changefreq><priority>1.0</priority></url>`,
        ];

        const categorySlugs = new Set<string>();
        for (const c of cats ?? []) {
          if (!c.slug || /[^a-z0-9-]/i.test(c.slug)) continue;
          categorySlugs.add(c.slug);
          const lastmod = (c.updated_at || new Date().toISOString()).slice(0, 10);
          urls.push(`<url><loc>${SITE_URL}/${c.slug}</loc><lastmod>${lastmod}</lastmod><changefreq>weekly</changefreq><priority>0.8</priority></url>`);
        }
        for (const a of arts ?? []) {
          if (!categorySlugs.has(a.category_slug) || !a.article_slug) continue;
          if (/[^a-z0-9-]/i.test(a.category_slug) || /[^a-z0-9-]/i.test(a.article_slug)) continue;
          const lastmod = (a.updated_at || a.published_date || new Date().toISOString()).slice(0, 10);
          urls.push(`<url><loc>${SITE_URL}/${a.category_slug}/${a.article_slug}</loc><lastmod>${lastmod}</lastmod><changefreq>weekly</changefreq><priority>0.7</priority></url>`);
        }

        const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join("\n")}
</urlset>`;
        return new Response(xml, {
          headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600" },
        });
      },
    },
  },
});
