
ALTER TABLE public.affiliate_clicks
  ADD COLUMN IF NOT EXISTS utm_source text,
  ADD COLUMN IF NOT EXISTS utm_medium text,
  ADD COLUMN IF NOT EXISTS utm_campaign text,
  ADD COLUMN IF NOT EXISTS utm_content text,
  ADD COLUMN IF NOT EXISTS utm_term text;

CREATE INDEX IF NOT EXISTS affiliate_clicks_created_at_idx ON public.affiliate_clicks (created_at DESC);
CREATE INDEX IF NOT EXISTS affiliate_clicks_category_idx ON public.affiliate_clicks (category_slug);
CREATE INDEX IF NOT EXISTS affiliate_clicks_placement_idx ON public.affiliate_clicks (placement);
