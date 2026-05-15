import { createFileRoute } from "@tanstack/react-router";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

function buildDestination(rawUrl: string, params: Record<string, string | null>) {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return null;
  }
  // Only allow http(s) — block javascript:, data:, etc.
  if (url.protocol !== "http:" && url.protocol !== "https:") return null;

  const utms: Record<string, string> = {
    utm_source: params.utm_source || "moneyme",
    utm_medium: params.utm_medium || "affiliate",
  };
  if (params.utm_campaign) utms.utm_campaign = params.utm_campaign;
  if (params.utm_content) utms.utm_content = params.utm_content;
  if (params.utm_term) utms.utm_term = params.utm_term;

  for (const [k, v] of Object.entries(utms)) {
    if (!url.searchParams.has(k)) url.searchParams.set(k, v);
  }
  return url.toString();
}

async function logAndRedirect(request: Request, q: URLSearchParams) {
  const rawUrl = q.get("u") || "";
  const category_slug = q.get("c");
  const article_slug = q.get("a");
  const placement = q.get("p");
  const cta_label = q.get("l");
  const utm_term = q.get("t");

  const utm_source = "moneyme";
  const utm_medium = "affiliate";
  const utm_campaign = category_slug;
  const utm_content = [article_slug, placement].filter(Boolean).join("-") || placement;

  const destination = buildDestination(rawUrl, {
    utm_source,
    utm_medium,
    utm_campaign,
    utm_content,
    utm_term,
  });

  if (!destination) {
    return new Response("Invalid destination URL", { status: 400 });
  }

  // Best-effort log; never block the redirect.
  try {
    await supabaseAdmin.from("affiliate_clicks").insert({
      destination_url: destination,
      category_slug,
      article_slug,
      cta_label,
      placement,
      referrer: request.headers.get("referer"),
      user_agent: request.headers.get("user-agent"),
      utm_source,
      utm_medium,
      utm_campaign,
      utm_content,
      utm_term,
    });
  } catch (e) {
    console.error("[affiliate go] log failed", e);
  }

  return new Response(null, {
    status: 302,
    headers: {
      Location: destination,
      "Cache-Control": "no-store",
      "Referrer-Policy": "no-referrer-when-downgrade",
    },
  });
}

export const Route = createFileRoute("/api/public/go")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        return logAndRedirect(request, url.searchParams);
      },
      // sendBeacon issues POST with the same query string
      POST: async ({ request }) => {
        const url = new URL(request.url);
        return logAndRedirect(request, url.searchParams);
      },
    },
  },
});
