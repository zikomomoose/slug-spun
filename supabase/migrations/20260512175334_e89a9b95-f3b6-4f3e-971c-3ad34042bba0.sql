
ALTER TABLE public.campaigns ADD COLUMN IF NOT EXISTS display_order integer NOT NULL DEFAULT 0;
CREATE INDEX IF NOT EXISTS idx_campaigns_display_order ON public.campaigns(display_order);

INSERT INTO storage.buckets (id, name, public)
VALUES ('campaign-images', 'campaign-images', true)
ON CONFLICT (id) DO UPDATE SET public = true;

DROP POLICY IF EXISTS "Public read campaign images" ON storage.objects;
CREATE POLICY "Public read campaign images"
ON storage.objects FOR SELECT
USING (bucket_id = 'campaign-images');

DROP POLICY IF EXISTS "Admins manage campaign images" ON storage.objects;
CREATE POLICY "Admins manage campaign images"
ON storage.objects FOR ALL
USING (bucket_id = 'campaign-images' AND public.has_role(auth.uid(), 'admin'))
WITH CHECK (bucket_id = 'campaign-images' AND public.has_role(auth.uid(), 'admin'));
