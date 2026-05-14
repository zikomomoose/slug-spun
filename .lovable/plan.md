## What changes

### 1. OG image — informational
Standard size: **1200 × 630 px** (1.91:1, JPG/PNG, under 1 MB). I'll add a small helper note next to the OG upload field in the CMS.

### 2. CTA button on every blog
Add a new field **`cta_button_label`** (text) so every article renders a guaranteed CTA button using `primary_cta_link`, even when the AI body doesn't include a `#cta` placeholder. Default copy: *"Join 250k Others Who Saved"*.

### 3. Slug = category hub, with multiple articles underneath

URL structure becomes:
```
/finance                   → category hub (lists all finance articles)
/finance/i-tried-every-trick → individual article
```

Existing `campaigns` table is repurposed as **category** metadata (hub headline, hero, partner logos, comparison table, OG, etc.).
A new `articles` table holds the actual blog posts that live under a category.

#### Database
New `articles` table:
- `id` (uuid PK)
- `category_slug` (text, FK → campaigns.slug, on delete cascade)
- `article_slug` (text) — unique together with category_slug
- `headline`, `subheadline`, `hero_image_url`, `og_image_url`
- `blog_content` (HTML), `author_name`, `read_time`, `published_date`
- `primary_cta_link`, `cta_button_label`, `meta_title`, `seo_description`
- `display_order` (int, default 0)
- timestamps + RLS (public read, admin write)

Also add `cta_button_label` to `campaigns` for the hub-level CTA.

#### Routes
- `src/routes/$slug.tsx` → becomes the **category hub**: shows category headline, hero, intro, the comparison table / featured deals, and a vertical feed of all articles in that category (Upworthy-style cards, same look as homepage feed).
- New `src/routes/$slug.$article.tsx` → the individual article page using the current Upworthy article template (curiosity-gap hero, share rail, prose, mid-story CTA, sticky bottom CTA, featured deals from the parent category). The mandatory CTA button uses `cta_button_label` + `primary_cta_link`.

#### Homepage
Switch the "Daily Drop" feed to list **articles** (joined with their parent category for the tag) instead of campaigns. Sorted by `display_order` desc, then `published_date` desc.

#### Admin CMS
- Each campaign card gets an **"Articles"** sub-section: list of articles (sorted by display_order), with **+ Add article**, edit, delete, and AI-generate buttons.
- Article editor modal mirrors the current campaign editor (image upload, fields, AI generate, preview button), plus the new `cta_button_label` field and a `display_order` input.
- Campaign editor keeps category-level fields and adds `cta_button_label` for the hub CTA.

#### Feeds
- `sitemap.xml` includes `/category` + every `/category/article`.
- `rss.xml` lists articles (not categories) with full link, headline, og image, published_date.

#### Backwards compatibility
For each currently seeded campaign, I'll auto-create one starter article (copying its current `blog_content`, `author_name`, `read_time`, `headline`, etc.) so existing URLs like `/best-credit-cards` still have at least one article when accessed as `/best-credit-cards/<original-slug>`. The `/[slug]` URL itself becomes the hub view.

## Technical notes

- All article-related server functions added to `src/lib/admin.functions.ts` (`adminListArticles`, `adminUpsertArticle`, `adminDeleteArticle`, `adminGenerateArticleContent`).
- Article preview route updated to read article-shaped data from localStorage.
- The mid-story CTA on article pages renders unconditionally when `primary_cta_link` is set — uses `cta_button_label` if provided, else falls back to the dynamic "See Why X Is Trending Now" copy.
- `loaderDeps` not needed; loaders fetch by params.

## Out of scope
- No changes to auth, no changes to leads table, no changes to site-wide design tokens.
