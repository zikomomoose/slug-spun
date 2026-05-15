export type AffiliateClickPayload = {
  destination_url: string;
  category_slug?: string | null;
  article_slug?: string | null;
  cta_label?: string | null;
  placement?: string | null;
};

/**
 * Build the tracking-redirect URL. Hitting this URL logs the click on the
 * server and 302s to the destination with UTM params appended. Use it as
 * the `href` of affiliate links so the click is logged even when JS is
 * disabled or navigation interrupts a fetch.
 */
export function buildTrackedHref(p: AffiliateClickPayload): string {
  const q = new URLSearchParams();
  q.set("u", p.destination_url);
  if (p.category_slug) q.set("c", p.category_slug);
  if (p.article_slug) q.set("a", p.article_slug);
  if (p.placement) q.set("p", p.placement);
  if (p.cta_label) q.set("l", p.cta_label.slice(0, 120));
  return `/api/public/go?${q.toString()}`;
}

/**
 * Fire-and-forget click logger using sendBeacon (falls back to fetch with
 * keepalive). Safe to call from an onClick handler — does not block
 * navigation. Use ALONGSIDE buildTrackedHref only if you want belt-and-
 * suspenders logging; the redirect endpoint already logs the click.
 */
export function trackAffiliateClick(p: AffiliateClickPayload) {
  if (typeof window === "undefined") return;
  try {
    const url = buildTrackedHref(p) + "&beacon=1";
    if (navigator.sendBeacon) {
      navigator.sendBeacon(url);
      return;
    }
    void fetch(url, { method: "POST", keepalive: true });
  } catch {
    // never block navigation on analytics
  }
}
