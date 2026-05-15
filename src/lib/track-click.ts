import { supabase } from "@/integrations/supabase/client";

export type AffiliateClickPayload = {
  destination_url: string;
  category_slug?: string | null;
  article_slug?: string | null;
  cta_label?: string | null;
  placement?: string | null;
};

/**
 * Fire-and-forget affiliate click logger. Safe to call from an onClick
 * handler — does not block navigation.
 */
export function trackAffiliateClick(p: AffiliateClickPayload) {
  try {
    void supabase.from("affiliate_clicks").insert({
      destination_url: p.destination_url,
      category_slug: p.category_slug ?? null,
      article_slug: p.article_slug ?? null,
      cta_label: p.cta_label ?? null,
      placement: p.placement ?? null,
      referrer: typeof document !== "undefined" ? document.referrer || null : null,
      user_agent: typeof navigator !== "undefined" ? navigator.userAgent : null,
    });
  } catch {
    // never block navigation on analytics
  }
}
