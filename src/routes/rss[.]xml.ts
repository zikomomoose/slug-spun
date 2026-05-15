import { createFileRoute } from "@tanstack/react-router";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

const SITE_URL = "https://moneyme.ink";
const SITE_NAME = "Moneyme";
const SITE_DESC = "Editor-vetted buyer's guides for finance, travel, tech, and more.";

function escapeXml(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export const Route = createFileRoute("/rss.xml")({
  server: {
    handlers: {
      GET: async () => {
        const { data, error } = await supabaseAdmin
          .from("articles")
          .select("category_slug, article_slug, headline, subheadline, seo_description, author_name, published_date, updated_at, hero_image_url")
          .is("deleted_at", null)
          .order("published_date", { ascending: false })
          .limit(50);

        if (error) return new Response(`Error: ${error.message}`, { status: 500 });

        const items = (data ?? [])
          .filter((a) => a.category_slug && a.article_slug && !/[^a-z0-9-]/i.test(a.category_slug) && !/[^a-z0-9-]/i.test(a.article_slug))
          .map((a) => {
            const link = `${SITE_URL}/${a.category_slug}/${a.article_slug}`;
            const date = new Date(a.published_date || a.updated_at || Date.now()).toUTCString();
            const desc = a.seo_description || a.subheadline || "";
            return `    <item>
      <title>${escapeXml(a.headline || a.article_slug)}</title>
      <link>${link}</link>
      <guid isPermaLink="true">${link}</guid>
      <pubDate>${date}</pubDate>
      ${a.author_name ? `<dc:creator>${escapeXml(a.author_name)}</dc:creator>` : ""}
      <description>${escapeXml(desc)}</description>
      ${a.hero_image_url ? `<enclosure url="${escapeXml(a.hero_image_url)}" type="image/jpeg" />` : ""}
    </item>`;
          })
          .join("\n");

        const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel>
    <title>${SITE_NAME}</title>
    <link>${SITE_URL}</link>
    <description>${SITE_DESC}</description>
    <language>en-us</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
${items}
  </channel>
</rss>`;

        return new Response(xml, {
          headers: { "Content-Type": "application/rss+xml; charset=utf-8", "Cache-Control": "public, max-age=3600" },
        });
      },
    },
  },
});
