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
          .from("campaigns")
          .select("slug, headline, subheadline, seo_description, author_name, published_date, updated_at, hero_image_url")
          .order("published_date", { ascending: false })
          .limit(50);

        if (error) {
          return new Response(`Error: ${error.message}`, { status: 500 });
        }

        const items = (data ?? [])
          .filter((c) => c.slug && !/[^a-z0-9-]/i.test(c.slug))
          .map((c) => {
            const link = `${SITE_URL}/${c.slug}`;
            const date = new Date(c.published_date || c.updated_at || Date.now()).toUTCString();
            const desc = c.seo_description || c.subheadline || "";
            return `    <item>
      <title>${escapeXml(c.headline || c.slug)}</title>
      <link>${link}</link>
      <guid isPermaLink="true">${link}</guid>
      <pubDate>${date}</pubDate>
      ${c.author_name ? `<dc:creator>${escapeXml(c.author_name)}</dc:creator>` : ""}
      <description>${escapeXml(desc)}</description>
      ${c.hero_image_url ? `<enclosure url="${escapeXml(c.hero_image_url)}" type="image/jpeg" />` : ""}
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
          headers: {
            "Content-Type": "application/rss+xml; charset=utf-8",
            "Cache-Control": "public, max-age=3600",
          },
        });
      },
    },
  },
});
