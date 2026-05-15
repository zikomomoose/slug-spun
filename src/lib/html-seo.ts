/**
 * Non-destructive HTML post-processing for blog content rendered via
 * dangerouslySetInnerHTML. Adds Core Web Vitals + SEO improvements
 * WITHOUT changing markup structure or visual layout:
 *  - loading="lazy" + decoding="async" on <img> (skips first image)
 *  - rel="sponsored nofollow noopener" + target="_blank" on outbound <a>
 *    (internal links and social share links untouched)
 */

const INTERNAL_HOSTS = new Set([
  "moneyme.ink",
  "www.moneyme.ink",
  "slug-spun.lovable.app",
]);

const SOCIAL_HOSTS = new Set([
  "facebook.com", "www.facebook.com",
  "twitter.com", "www.twitter.com", "x.com", "www.x.com",
  "instagram.com", "www.instagram.com",
  "linkedin.com", "www.linkedin.com",
  "youtube.com", "www.youtube.com", "youtu.be",
  "wa.me", "api.whatsapp.com",
  "t.me",
]);

function isExternalAffiliate(href: string): boolean {
  if (!href) return false;
  if (href.startsWith("#") || href.startsWith("/") || href.startsWith("mailto:") || href.startsWith("tel:")) return false;
  try {
    const u = new URL(href);
    if (u.protocol !== "http:" && u.protocol !== "https:") return false;
    const host = u.hostname.toLowerCase();
    if (INTERNAL_HOSTS.has(host)) return false;
    if (SOCIAL_HOSTS.has(host)) return false;
    return true;
  } catch {
    return false;
  }
}

export function enhanceArticleHtml(html: string): string {
  if (!html) return html;
  let out = html;
  let imgIndex = 0;

  // Lazy-load images below the fold; first image stays eager (potential LCP)
  out = out.replace(/<img\b([^>]*)>/gi, (match, attrs: string) => {
    const idx = imgIndex++;
    const hasLoading = /\bloading\s*=/.test(attrs);
    const hasDecoding = /\bdecoding\s*=/.test(attrs);
    let next = attrs;
    if (!hasLoading) next += idx === 0 ? ' loading="eager"' : ' loading="lazy"';
    if (!hasDecoding) next += ' decoding="async"';
    return `<img${next}>`;
  });

  // Add rel="sponsored nofollow" to outbound (non-internal, non-social) links
  out = out.replace(/<a\b([^>]*?)>/gi, (match, attrs: string) => {
    const hrefMatch = attrs.match(/\bhref\s*=\s*"([^"]*)"/i);
    if (!hrefMatch) return match;
    const href = hrefMatch[1];
    if (!isExternalAffiliate(href)) return match;

    let next = attrs;
    const relMatch = next.match(/\brel\s*=\s*"([^"]*)"/i);
    const required = ["sponsored", "nofollow", "noopener"];
    if (relMatch) {
      const existing = relMatch[1].split(/\s+/).filter(Boolean);
      const merged = Array.from(new Set([...existing, ...required])).join(" ");
      next = next.replace(/\brel\s*=\s*"[^"]*"/i, `rel="${merged}"`);
    } else {
      next += ` rel="${required.join(" ")}"`;
    }
    if (!/\btarget\s*=/.test(next)) next += ' target="_blank"';
    return `<a${next}>`;
  });

  return out;
}
