
ALTER TABLE public.campaigns
  ADD COLUMN IF NOT EXISTS comparison_rows jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS lead_headline text,
  ADD COLUMN IF NOT EXISTS lead_subheadline text,
  ADD COLUMN IF NOT EXISTS lead_cta_label text,
  ADD COLUMN IF NOT EXISTS meta_title text,
  ADD COLUMN IF NOT EXISTS og_image_url text;

CREATE TABLE IF NOT EXISTS public.site_settings (
  id boolean PRIMARY KEY DEFAULT true CHECK (id = true),
  logo_url text,
  brand_name text NOT NULL DEFAULT 'Moneyme.ink',
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read site_settings" ON public.site_settings
  FOR SELECT USING (true);

CREATE POLICY "Admins manage site_settings" ON public.site_settings
  FOR ALL USING (public.has_role(auth.uid(), 'admin'));

INSERT INTO public.site_settings (id, brand_name) VALUES (true, 'Moneyme.ink')
  ON CONFLICT (id) DO NOTHING;

UPDATE public.campaigns SET
  comparison_rows = '[
    {"provider":"BlueShield","price":"$29/mo","best_for":"Overall value","rating":"4.9"},
    {"provider":"WellCare","price":"$41/mo","best_for":"Coverage breadth","rating":"4.8"},
    {"provider":"HealthFirst","price":"$53/mo","best_for":"Customer support","rating":"4.7"},
    {"provider":"BudgetMed","price":"$19/mo","best_for":"Budget pick","rating":"4.6"}
  ]'::jsonb,
  lead_headline = 'Get Exclusive Access to Verified Savings.',
  lead_subheadline = 'Join 250k+ readers receiving curated health offers, expert reviews and limited-time discounts.',
  lead_cta_label = 'Unlock Verified Savings',
  meta_title = 'Best Health Insurance Plans 2026 — Moneyme.ink'
WHERE slug = 'health';

UPDATE public.campaigns SET
  comparison_rows = '[
    {"provider":"Lemonade","price":"$25/mo","best_for":"Overall value","rating":"4.9"},
    {"provider":"Geico","price":"$38/mo","best_for":"Coverage breadth","rating":"4.8"},
    {"provider":"State Farm","price":"$49/mo","best_for":"Customer support","rating":"4.7"},
    {"provider":"Progressive","price":"$22/mo","best_for":"Budget pick","rating":"4.6"}
  ]'::jsonb,
  lead_headline = 'Lock in Pre-Negotiated Insurance Rates.',
  lead_subheadline = 'Members get exclusive quotes from top-rated insurers — averaging 32% less than retail.',
  lead_cta_label = 'Get My Free Quote',
  meta_title = 'Top Insurance Providers Compared — Moneyme.ink'
WHERE slug = 'insurance';
