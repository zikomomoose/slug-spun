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
    const [campaigns, leads] = await Promise.all([
      supabaseAdmin.from("campaigns").select("*").order("slug"),
      supabaseAdmin.from("leads").select("*").order("created_at", { ascending: false }).limit(200),
    ]);
    if (campaigns.error) throw campaigns.error;
    if (leads.error) throw leads.error;
    return { campaigns: campaigns.data, leads: leads.data };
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
      if (existing) throw new Error(`A campaign with slug "${c.slug}" already exists`);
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
- Include EXACTLY ONE mid-story CTA button placed roughly halfway through, formatted as: <a class="upworthy-cta" href="#cta">See Why This Is Trending Now</a> (or a similarly viral copy variant like "Join 250k Others Who Saved"). The href "#cta" is a placeholder the site replaces with the affiliate link.
- Tone: viral editorial, human-first, slightly emotional. Avoid corporate jargon.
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
