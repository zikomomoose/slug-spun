import { createFileRoute } from "@tanstack/react-router";
import { timingSafeEqual } from "node:crypto";
import { z } from "zod";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type, x-meekdot-key",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Cache-Control": "no-store",
};

const articleSchema = z.object({
  category_slug: z.string().trim().min(1).max(100).regex(/^[a-z0-9-]+$/i),
  article_slug: z.string().trim().min(1).max(160).regex(/^[a-z0-9-]+$/i),
  headline: z.string().trim().min(1).max(500),
  subheadline: z.string().trim().max(1000).nullable().optional(),
  hero_image_url: z.string().url().max(2048).nullable().optional(),
  blog_content: z.string().max(500_000).nullable().optional(),
  author_name: z.string().trim().max(200).nullable().optional(),
  read_time: z.string().trim().max(100).nullable().optional(),
  primary_cta_link: z.string().url().max(2048).nullable().optional(),
  cta_button_label: z.string().trim().max(200).nullable().optional(),
  meta_title: z.string().trim().max(300).nullable().optional(),
  seo_description: z.string().trim().max(1000).nullable().optional(),
}).strict();

const requestSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("list_categories") }).strict(),
  z.object({ action: z.literal("list_articles") }).strict(),
  z.object({ action: z.literal("upsert_article"), article: articleSchema }).strict(),
  z.object({ action: z.literal("list_affiliate_clicks"), days: z.number().int().min(1).max(3650) }).strict(),
]);

function json(body: unknown, status = 200) {
  return Response.json(body, { status, headers: corsHeaders });
}

function authorized(request: Request, expected: string | undefined) {
  const provided = request.headers.get("x-meekdot-key");
  if (!provided || !expected) return false;
  const actualBytes = new TextEncoder().encode(provided);
  const expectedBytes = new TextEncoder().encode(expected);
  return actualBytes.length === expectedBytes.length && timingSafeEqual(actualBytes, expectedBytes);
}

async function handlePost(request: Request) {
  const apiKey = process.env["MEEKDOT_API_KEY"];
  if (!authorized(request, apiKey)) return json({ error: "Unauthorized" }, 401);

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return json({ error: "Request body must be valid JSON" }, 400);
  }

  const parsed = requestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return json({ error: "Invalid request", details: parsed.error.flatten() }, 400);
  }

  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const payload = parsed.data;

  if (payload.action === "list_categories") {
    const { data, error } = await supabaseAdmin
      .from("campaigns")
      .select("slug, category_name, headline, subheadline")
      .order("slug");
    if (error) throw error;
    return json({ categories: data ?? [] });
  }

  if (payload.action === "list_articles") {
    const { data, error } = await supabaseAdmin
      .from("articles")
      .select("id, category_slug, article_slug, headline, author_name, published_date")
      .is("deleted_at", null)
      .order("published_date", { ascending: false, nullsFirst: false })
      .limit(200);
    if (error) throw error;
    return json({ articles: data ?? [] });
  }

  if (payload.action === "list_affiliate_clicks") {
    const since = new Date(Date.now() - payload.days * 24 * 60 * 60 * 1000).toISOString();
    const { data, error } = await supabaseAdmin
      .from("affiliate_clicks")
      .select("created_at, category_slug, article_slug, placement, cta_label, destination_url")
      .gte("created_at", since)
      .order("created_at", { ascending: false })
      .limit(5000);
    if (error) throw error;
    return json({ affiliate_clicks: data ?? [] });
  }

  const article = payload.article;
  const { data: existing, error: lookupError } = await supabaseAdmin
    .from("articles")
    .select("id")
    .eq("category_slug", article.category_slug)
    .eq("article_slug", article.article_slug)
    .maybeSingle();
  if (lookupError) throw lookupError;

  if (existing) {
    const { data, error } = await supabaseAdmin
      .from("articles")
      .update(article)
      .eq("id", existing.id)
      .select("id")
      .single();
    if (error) throw error;
    return json({ id: data.id, created: false });
  }

  const { data, error } = await supabaseAdmin
    .from("articles")
    .insert(article)
    .select("id")
    .single();
  if (error) throw error;
  return json({ id: data.id, created: true });
}

export const Route = createFileRoute("/api/public/meekdot-api")({
  server: {
    handlers: {
      OPTIONS: async () => new Response(null, { status: 204, headers: corsHeaders }),
      GET: async () => json({ error: "Method not allowed" }, 405),
      POST: async ({ request }) => {
        try {
          return await handlePost(request);
        } catch (error) {
          console.error("[meekdot-api] request failed", error);
          return json({ error: "Internal server error" }, 500);
        }
      },
    },
  },
});