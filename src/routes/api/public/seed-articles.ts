import { createFileRoute } from "@tanstack/react-router";
import { SEED_TOPICS } from "@/lib/seed-topics";

const SEED_TOKEN = "moneyme-seed-2026-9f3a";

type Generated = {
  subheadline: string;
  meta_title: string;
  seo_description: string;
  author_name: string;
  read_time: string;
  blog_content: string;
};

async function generate(topic: (typeof SEED_TOPICS)[number], apiKey: string): Promise<Generated> {
  const prompt = `You are an editorial writer for Moneyme, a premium consumer-money publication (The Verge x NerdWallet voice).

Article title: "${topic.title}"
Category: "${topic.category_slug}"
Target search keyword: "${topic.keyword}"
Format: ${topic.format}
Funnel stage: ${topic.stage}

Return ONLY valid JSON (no markdown fences) matching exactly:
{
  "subheadline": "One-sentence deck under 160 characters",
  "meta_title": "SEO title under 60 characters including the target keyword",
  "seo_description": "Meta description under 155 characters including the target keyword",
  "author_name": "Realistic full name",
  "read_time": "X min read",
  "blog_content": "<p>Long HTML article body...</p>"
}

Rules:
- "blog_content" must be 900-1300 words of clean semantic HTML using <h2>, <h3>, <p>, <ul>, <li>, <strong>, <em>, <table> (only where a comparison genuinely helps) and <blockquote>. No <html>, <body>, <head>, <script>, inline styles or markdown.
- Open with a punchy, human hook paragraph, then 4-6 <h2> sections that match the ${topic.format} format and genuinely answer the search intent behind "${topic.keyword}".
- Naturally use the keyword in the first paragraph and in at least one <h2>.
- Include at least one <blockquote> pull-quote and one <ul> of concrete, specific takeaways.
- End with a short "The bottom line" <h2> section.
- No invented statistics, studies, testimonials or named prices presented as verified facts. Speak in ranges and general terms instead.
- Do NOT include CTA buttons or links; the site renders the CTA automatically.`;

  const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model: "google/gemini-2.5-flash",
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: "You output only valid JSON." },
        { role: "user", content: prompt },
      ],
    }),
  });
  if (!res.ok) throw new Error(`AI ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const json = await res.json();
  const text: string = json.choices?.[0]?.message?.content ?? "";
  const cleaned = text.replace(/```json\s*|\s*```/g, "").trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    try {
      const m = cleaned.match(/\{[\s\S]*\}/);
      if (m) return JSON.parse(m[0]);
    } catch {
      /* fall through to salvage */
    }
    const field = (k: string) => {
      const m = cleaned.match(new RegExp(`"${k}"\\s*:\\s*"([\\s\\S]*?)"\\s*,\\s*"`));
      return m ? m[1].replace(/\\"/g, '"').replace(/\\n/g, " ") : "";
    };
    const bodyMatch = cleaned.match(/"blog_content"\s*:\s*"([\s\S]*)"\s*\}?\s*$/);
    if (!bodyMatch) throw new Error("AI returned invalid JSON");
    const body = bodyMatch[1].replace(/\\n/g, "\n").replace(/\\"/g, '"').replace(/"\s*\}\s*$/, "");
    return {
      subheadline: field("subheadline"),
      meta_title: field("meta_title"),
      seo_description: field("seo_description"),
      author_name: field("author_name") || "Moneyme Editorial",
      read_time: field("read_time") || "7 min read",
      blog_content: body,
    };
  }
}

export const Route = createFileRoute("/api/public/seed-articles")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const body = (await request.json()) as { token?: string; start?: number; count?: number; onlyMissing?: boolean };
        if (body.token !== SEED_TOKEN) return new Response("Unauthorized", { status: 401 });
        const apiKey = process.env["LOVABLE_API_KEY"];
        if (!apiKey) return new Response("No API key", { status: 500 });
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

        const start = body.start ?? 0;
        const count = body.count ?? 5;
        let batch = SEED_TOPICS.slice(start, start + count);
        if (body.onlyMissing) {
          const { data: existing } = await supabaseAdmin.from("articles").select("category_slug, article_slug");
          const have = new Set((existing ?? []).map((r) => `${r.category_slug}/${r.article_slug}`));
          batch = batch.filter((t) => !have.has(`${t.category_slug}/${t.article_slug}`));
        }
        const results: Array<{ slug: string; ok: boolean; error?: string }> = [];

        await Promise.all(
          batch.map(async (topic) => {
            try {
              const g = await generate(topic, apiKey);
              const { error } = await supabaseAdmin.from("articles").upsert(
                {
                  category_slug: topic.category_slug,
                  article_slug: topic.article_slug,
                  headline: topic.title,
                  subheadline: g.subheadline,
                  meta_title: g.meta_title,
                  seo_description: g.seo_description,
                  author_name: g.author_name,
                  read_time: g.read_time,
                  blog_content: g.blog_content,
                  display_order: 100 - topic.n,
                  published_date: new Date().toISOString(),
                },
                { onConflict: "category_slug,article_slug" },
              );
              if (error) throw error;
              results.push({ slug: `${topic.category_slug}/${topic.article_slug}`, ok: true });
            } catch (e) {
              results.push({
                slug: `${topic.category_slug}/${topic.article_slug}`,
                ok: false,
                error: e instanceof Error ? e.message : String(e),
              });
            }
          }),
        );

        return new Response(JSON.stringify({ total: SEED_TOPICS.length, start, results }), {
          headers: { "content-type": "application/json" },
        });
      },
    },
  },
});
