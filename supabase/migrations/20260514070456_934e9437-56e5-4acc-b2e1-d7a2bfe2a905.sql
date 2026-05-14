CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TABLE public.articles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_slug text NOT NULL REFERENCES public.campaigns(slug) ON DELETE CASCADE,
  article_slug text NOT NULL,
  headline text NOT NULL,
  subheadline text,
  hero_image_url text,
  og_image_url text,
  blog_content text,
  author_name text,
  read_time text,
  published_date timestamptz DEFAULT now(),
  primary_cta_link text,
  cta_button_label text,
  meta_title text,
  seo_description text,
  display_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (category_slug, article_slug)
);

CREATE INDEX idx_articles_category_slug ON public.articles(category_slug);
CREATE INDEX idx_articles_published_date ON public.articles(published_date DESC);

ALTER TABLE public.articles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read articles"
  ON public.articles FOR SELECT
  USING (true);

CREATE POLICY "Admins manage articles"
  ON public.articles FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER update_articles_updated_at
  BEFORE UPDATE ON public.articles
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.campaigns ADD COLUMN IF NOT EXISTS cta_button_label text;

INSERT INTO public.articles (
  category_slug, article_slug, headline, subheadline, hero_image_url, og_image_url,
  blog_content, author_name, read_time, published_date,
  primary_cta_link, meta_title, seo_description, display_order
)
SELECT
  c.slug,
  c.slug || '-feature',
  c.headline,
  c.subheadline,
  c.hero_image_url,
  c.og_image_url,
  c.blog_content,
  c.author_name,
  c.read_time,
  COALESCE(c.published_date, c.created_at, now()),
  c.primary_cta_link,
  c.meta_title,
  c.seo_description,
  COALESCE(c.display_order, 0)
FROM public.campaigns c
WHERE NOT EXISTS (
  SELECT 1 FROM public.articles a WHERE a.category_slug = c.slug
);