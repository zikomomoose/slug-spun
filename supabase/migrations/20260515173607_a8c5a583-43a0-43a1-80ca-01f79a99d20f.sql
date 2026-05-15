CREATE TABLE public.affiliate_clicks (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  category_slug TEXT,
  article_slug TEXT,
  destination_url TEXT NOT NULL,
  cta_label TEXT,
  placement TEXT,
  referrer TEXT,
  user_agent TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE INDEX idx_affiliate_clicks_created_at ON public.affiliate_clicks (created_at DESC);
CREATE INDEX idx_affiliate_clicks_category ON public.affiliate_clicks (category_slug);
CREATE INDEX idx_affiliate_clicks_article ON public.affiliate_clicks (article_slug);

ALTER TABLE public.affiliate_clicks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can record a click"
ON public.affiliate_clicks
FOR INSERT
WITH CHECK (true);

CREATE POLICY "Admins read affiliate clicks"
ON public.affiliate_clicks
FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins manage affiliate clicks"
ON public.affiliate_clicks
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));