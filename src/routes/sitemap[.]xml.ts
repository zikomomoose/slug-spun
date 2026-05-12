import { createFileRoute } from "@tanstack/react-router";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

const SITE_URL = "https://moneyme.ink";

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async () => {
        const { data, error } = await supabaseAdmin
          .from("campaigns")
          .select("slug, updated_at, published_date")
          .order("published_date", { ascending: false });

        if (error) {
          return new Response(`Error: ${error.message}`, { status: 500 });
        }

        const urls: string[] = [
          `<url><loc>${SITE_URL}/</loc><changefreq>daily</changefreq><priority>1.0</priority></url>`,
        ];

        for (const c of data ?? []) {
          if (!c.slug || /[^a-z0-9-]/i.test(c.slug)) continue;
          const lastmod = (c.updated_at || c.published_date || new Date().toISOString()).slice(0, 10);
          urls.push(
            `<url><loc>${SITE_URL}/${c.slug}</loc><lastmod>${lastmod}</lastmod><changefreq>weekly</changefreq><priority>0.8</priority></url>`,
          );
        }

        const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join("\n")}
</urlset>`;

        return new Response(xml, {
          headers: {
            "Content-Type": "application/xml; charset=utf-8",
            "Cache-Control": "public, max-age=3600",
          },
        });
      },
    },
  },
});
