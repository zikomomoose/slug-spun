import { createServerFn } from "@tanstack/react-start";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

function checkPassword(password: string) {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) throw new Error("Admin password not configured");
  if (password !== expected) throw new Error("Invalid password");
}

export const adminLogin = createServerFn({ method: "POST" })
  .inputValidator((d: { password: string }) => d)
  .handler(async ({ data }) => {
    checkPassword(data.password);
    return { ok: true };
  });

export const adminListData = createServerFn({ method: "POST" })
  .inputValidator((d: { password: string }) => d)
  .handler(async ({ data }) => {
    checkPassword(data.password);
    const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
    const [campaigns, articles, leads, clicks] = await Promise.all([
      supabaseAdmin.from("campaigns").select("*").order("slug"),
      supabaseAdmin.from("articles").select("*").is("deleted_at", null).order("display_order", { ascending: false }),
      supabaseAdmin.from("leads").select("*").order("created_at", { ascending: false }).limit(200),
      supabaseAdmin
        .from("affiliate_clicks")
        .select("created_at, category_slug, article_slug, placement, cta_label, destination_url")
        .gte("created_at", since)
        .order("created_at", { ascending: false })
        .limit(5000),
    ]);
    if (campaigns.error) throw campaigns.error;
    if (articles.error) throw articles.error;
    if (leads.error) throw leads.error;
    if (clicks.error) throw clicks.error;
    return {
      campaigns: campaigns.data,
      articles: articles.data,
      leads: leads.data,
      clicks: clicks.data ?? [],
    };
  });

function csvEscape(v: unknown): string {
  if (v === null || v === undefined) return "";
  const s = String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export const adminExportClicksCsv = createServerFn({ method: "POST" })
  .inputValidator((d: {
    password: string;
    from?: string | null;
    to?: string | null;
    category_slug?: string | null;
    placement?: string | null;
  }) => d)
  .handler(async ({ data }) => {
    checkPassword(data.password);
    let q = supabaseAdmin
      .from("affiliate_clicks")
      .select("created_at, category_slug, article_slug, placement, cta_label, destination_url, utm_source, utm_medium, utm_campaign, utm_content, referrer, user_agent")
      .order("created_at", { ascending: false })
      .limit(50000);
    if (data.from) q = q.gte("created_at", data.from);
    if (data.to) q = q.lte("created_at", data.to);
    if (data.category_slug) q = q.eq("category_slug", data.category_slug);
    if (data.placement) q = q.eq("placement", data.placement);
    const { data: rows, error } = await q;
    if (error) throw error;
    const cols = [
      "created_at", "category_slug", "article_slug", "placement", "cta_label",
      "destination_url", "utm_source", "utm_medium", "utm_campaign", "utm_content",
      "referrer", "user_agent",
    ];
    const header = cols.join(",");
    const body = (rows ?? []).map((r: any) => cols.map((c) => csvEscape(r[c])).join(",")).join("\n");
    return { csv: header + "\n" + body, count: rows?.length ?? 0 };
  });

export const adminListClicks = createServerFn({ method: "POST" })
  .inputValidator((d: { password: string; days?: number }) => d)
  .handler(async ({ data }) => {
    checkPassword(data.password);
    const days = data.days ?? 30;
    const to = new Date();
    const from = new Date(to.getTime() - days * 24 * 60 * 60 * 1000);
    const { data: rows, error } = await supabaseAdmin
      .from("affiliate_clicks")
      .select("created_at, category_slug, article_slug, placement, cta_label, destination_url")
      .gte("created_at", from.toISOString())
      .order("created_at", { ascending: false })
      .limit(5000);
    if (error) throw error;
    return {
      clicks: rows ?? [],
      window: { from: from.toISOString(), to: to.toISOString(), days },
      fetchedAt: new Date().toISOString(),
    };
  });

const SAMPLE_CLICKS: Array<{
  category_slug: string;
  article_slug: string;
  placement: string;
  cta_label: string;
  destination_url: string;
}> = [
  { category_slug: "health", article_slug: "best-vitamins-2026", placement: "blog_inline", cta_label: "Sample — Top vitamin", destination_url: "https://example.com/vitamins?sample=1" },
  { category_slug: "health", article_slug: "best-vitamins-2026", placement: "article_primary", cta_label: "Sample — Primary CTA", destination_url: "https://example.com/vitamins?sample=2" },
  { category_slug: "health", article_slug: "best-vitamins-2026", placement: "sticky_footer", cta_label: "Sample — Sticky", destination_url: "https://example.com/vitamins?sample=3" },
  { category_slug: "insurance", article_slug: "auto-insurance-deals", placement: "blog_inline", cta_label: "Sample — Insurance inline", destination_url: "https://example.com/insurance?sample=1" },
  { category_slug: "insurance", article_slug: "auto-insurance-deals", placement: "article_primary", cta_label: "Sample — Insurance primary", destination_url: "https://example.com/insurance?sample=2" },
  { category_slug: "shopping", article_slug: "best-deals-this-week", placement: "blog_inline", cta_label: "Sample — Deal A", destination_url: "https://example.com/shop?sample=1" },
  { category_slug: "shopping", article_slug: "best-deals-this-week", placement: "sticky_footer", cta_label: "Sample — Deal sticky", destination_url: "https://example.com/shop?sample=2" },
  { category_slug: "home", article_slug: "home-warranty-guide", placement: "article_primary", cta_label: "Sample — Warranty primary", destination_url: "https://example.com/home?sample=1" },
  { category_slug: "home", article_slug: "home-warranty-guide", placement: "blog_inline", cta_label: "Sample — Warranty inline", destination_url: "https://example.com/home?sample=2" },
  { category_slug: "shopping", article_slug: "best-deals-this-week", placement: "article_primary", cta_label: "Sample — Deal primary", destination_url: "https://example.com/shop?sample=3" },
];

export const adminInsertSampleClicks = createServerFn({ method: "POST" })
  .inputValidator((d: { password: string }) => d)
  .handler(async ({ data }) => {
    checkPassword(data.password);
    const now = Date.now();
    const rows = SAMPLE_CLICKS.map((s, i) => ({
      ...s,
      // Spread across the last ~6 days so "by day" has data
      created_at: new Date(now - i * 12 * 60 * 60 * 1000 - Math.random() * 60_000).toISOString(),
      utm_source: "moneyme",
      utm_medium: "affiliate",
      utm_campaign: s.category_slug,
      utm_content: `${s.article_slug}-${s.placement}`,
      cta_label: `[SAMPLE] ${s.cta_label}`,
      referrer: "https://moneyme.ink/admin",
      user_agent: "MoneymeAdminSample/1.0",
    }));
    const { error, count } = await supabaseAdmin
      .from("affiliate_clicks")
      .insert(rows, { count: "exact" });
    if (error) throw error;
    return { inserted: count ?? rows.length };
  });


export const adminUpsertCampaign = createServerFn({ method: "POST" })
  .inputValidator((d: { password: string; campaign: Record<string, any>; isNew?: boolean }) => d)
  .handler(async ({ data }) => {
    checkPassword(data.password);
    const c = data.campaign;
    if (!c.slug || typeof c.slug !== "string") throw new Error("Slug is required");

    if (data.isNew) {
      const { data: existing } = await supabaseAdmin
        .from("campaigns")
        .select("slug")
        .eq("slug", c.slug)
        .maybeSingle();
      if (existing) throw new Error(`A category with slug "${c.slug}" already exists`);
      const { error } = await supabaseAdmin.from("campaigns").insert(c as any);
      if (error) throw error;
    } else {
      const { slug, ...rest } = c;
      const { error } = await supabaseAdmin.from("campaigns").update(rest as any).eq("slug", slug);
      if (error) throw error;
    }
    return { ok: true };
  });

export const adminDeleteCampaign = createServerFn({ method: "POST" })
  .inputValidator((d: { password: string; slug: string }) => d)
  .handler(async ({ data }) => {
    checkPassword(data.password);
    const { error } = await supabaseAdmin.from("campaigns").delete().eq("slug", data.slug);
    if (error) throw error;
    return { ok: true };
  });

export const adminUpsertArticle = createServerFn({ method: "POST" })
  .inputValidator((d: { password: string; article: Record<string, any>; isNew?: boolean }) => d)
  .handler(async ({ data }) => {
    checkPassword(data.password);
    const a = data.article;
    if (!a.category_slug) throw new Error("Category is required");
    if (!a.article_slug) throw new Error("Article slug is required");
    if (!a.headline) throw new Error("Headline is required");
    if (!/^[a-z0-9-]+$/i.test(a.article_slug)) throw new Error("Article slug must be letters/numbers/hyphens only");

    if (data.isNew) {
      const { data: existing } = await supabaseAdmin
        .from("articles")
        .select("id")
        .eq("category_slug", a.category_slug)
        .eq("article_slug", a.article_slug)
        .maybeSingle();
      if (existing) throw new Error(`An article with slug "${a.article_slug}" already exists in this category`);
      const { id, ...insertData } = a;
      const { error } = await supabaseAdmin.from("articles").insert(insertData as any);
      if (error) throw error;
    } else {
      if (!a.id) throw new Error("Missing article id");
      const { id, ...rest } = a;
      const { error } = await supabaseAdmin.from("articles").update(rest as any).eq("id", id);
      if (error) throw error;
    }
    return { ok: true };
  });

export const adminDeleteArticle = createServerFn({ method: "POST" })
  .inputValidator((d: { password: string; id: string }) => d)
  .handler(async ({ data }) => {
    checkPassword(data.password);
    const { error } = await supabaseAdmin
      .from("articles")
      .update({ deleted_at: new Date().toISOString() } as any)
      .eq("id", data.id);
    if (error) throw error;
    return { ok: true };
  });

export const adminListDeletedArticles = createServerFn({ method: "POST" })
  .inputValidator((d: { password: string }) => d)
  .handler(async ({ data }) => {
    checkPassword(data.password);
    const { data: rows, error } = await supabaseAdmin
      .from("articles")
      .select("id, article_slug, category_slug, headline, author_name, deleted_at, hero_image_url")
      .not("deleted_at", "is", null)
      .order("deleted_at", { ascending: false });
    if (error) throw error;
    return { articles: rows ?? [] };
  });

export const adminRestoreArticle = createServerFn({ method: "POST" })
  .inputValidator((d: { password: string; id: string }) => d)
  .handler(async ({ data }) => {
    checkPassword(data.password);
    const { error } = await supabaseAdmin
      .from("articles")
      .update({ deleted_at: null } as any)
      .eq("id", data.id);
    if (error) throw error;
    return { ok: true };
  });

export const adminPurgeArticle = createServerFn({ method: "POST" })
  .inputValidator((d: { password: string; id: string }) => d)
  .handler(async ({ data }) => {
    checkPassword(data.password);
    const { error } = await supabaseAdmin.from("articles").delete().eq("id", data.id);
    if (error) throw error;
    return { ok: true };
  });

export const adminUploadImage = createServerFn({ method: "POST" })
  .inputValidator((d: { password: string; filename: string; contentType: string; dataBase64: string }) => d)
  .handler(async ({ data }) => {
    checkPassword(data.password);
    const ext = (data.filename.split(".").pop() || "bin").toLowerCase().replace(/[^a-z0-9]/g, "");
    const path = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const buf = Buffer.from(data.dataBase64, "base64");
    const { error } = await supabaseAdmin.storage
      .from("campaign-images")
      .upload(path, buf, { contentType: data.contentType, upsert: false });
    if (error) throw error;
    const { data: pub } = supabaseAdmin.storage.from("campaign-images").getPublicUrl(path);
    return { url: pub.publicUrl };
  });

export const adminGenerateCampaignContent = createServerFn({ method: "POST" })
  .inputValidator((d: { password: string; slug: string; category_name: string; headline: string }) => d)
  .handler(async ({ data }) => {
    checkPassword(data.password);
    const apiKey = process.env.LOVABLE_API_KEY;
    if (!apiKey) throw new Error("LOVABLE_API_KEY not configured");

    const prompt = `You are an editorial writer for a premium consumer-finance / lifestyle publication (think The Verge × NerdWallet).
Write a long-form buyer's guide article.

Category slug: "${data.slug}"
Subcategory: "${data.category_name}"
Headline: "${data.headline}"

Return ONLY valid JSON (no markdown fences) matching exactly:
{
  "author_name": "Realistic full name",
  "read_time": "X min read",
  "blog_content": "<p>Long HTML article body...</p>",
  "partner_logos": ["BrandA","BrandB","BrandC","BrandD","BrandE","BrandF"],
  "comparison_rows": [
    {"provider":"Brand name","price":"$XX/mo","best_for":"short reason","rating":"4.8"}
  ]
}

Rules:
- "blog_content" must be 700-1000 words of clean semantic HTML using <h2>, <h3>, <p>, <ul>, <li>, <strong>, <em>, and <blockquote>. Do NOT include <html>, <body>, <head>, <script>, or inline styles. No markdown.
- Open with a punchy, curiosity-gap hook paragraph (Upworthy voice — emotional, human, conversational), then 3-5 H2 sections covering: the human angle, what to look for, top picks (mention 2-3 of the partner brands inline as <strong>brand names</strong>), pricing reality, and the verdict.
- Include AT LEAST ONE <blockquote> in the body as a bold pull-quote that captures the article's most shareable line.
- Tone: viral editorial, human-first, slightly emotional. Avoid corporate jargon. Do NOT include any CTA buttons or links — the site renders the CTA automatically.
- "comparison_rows": exactly 5 rows. Use realistic, well-known brand names appropriate to the category. Vary prices and ratings between 4.3 and 4.9.
- "partner_logos": exactly 6 brand names, overlapping with the comparison_rows brands.
- "read_time" between "5 min read" and "9 min read".`;

    const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: "You output only valid JSON." },
          { role: "user", content: prompt },
        ],
      }),
    });
    if (!res.ok) throw new Error(`AI gateway error: ${res.status} ${await res.text()}`);
    const json = await res.json();
    const text: string = json.choices?.[0]?.message?.content ?? "";
    const cleaned = text.replace(/```json\s*|\s*```/g, "").trim();
    let parsed: { partner_logos: string[]; comparison_rows: any[]; blog_content?: string; author_name?: string; read_time?: string };
    try {
      parsed = JSON.parse(cleaned);
    } catch {
      const m = cleaned.match(/\{[\s\S]*\}/);
      if (!m) throw new Error("AI returned invalid JSON");
      parsed = JSON.parse(m[0]);
    }
    return parsed;
  });
