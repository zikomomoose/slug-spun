
-- Roles
CREATE TYPE public.app_role AS ENUM ('admin', 'user');

CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role app_role NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

CREATE POLICY "Users see own roles" ON public.user_roles FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Admins manage roles" ON public.user_roles FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- Campaigns
CREATE TABLE public.campaigns (
  slug TEXT PRIMARY KEY,
  category_name TEXT NOT NULL,
  headline TEXT NOT NULL,
  subheadline TEXT,
  hero_image_url TEXT,
  primary_cta_link TEXT,
  partner_logos JSONB DEFAULT '[]'::jsonb,
  seo_description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.campaigns ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read campaigns" ON public.campaigns FOR SELECT USING (true);
CREATE POLICY "Admins manage campaigns" ON public.campaigns FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- Leads
CREATE TABLE public.leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL,
  name TEXT,
  source_slug TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can submit leads" ON public.leads FOR INSERT WITH CHECK (true);
CREATE POLICY "Admins read leads" ON public.leads FOR SELECT USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins manage leads" ON public.leads FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- Seed test data
INSERT INTO public.campaigns (slug, category_name, headline, subheadline, hero_image_url, primary_cta_link, partner_logos, seo_description) VALUES
('health', 'Health Insurance', 'Affordable Health Coverage for You', 'Compare top-rated health plans in minutes', 'https://images.unsplash.com/photo-1505751172876-fa1923c5c528?w=1200', 'https://example.com/health', '["Aetna","Cigna","UnitedHealth"]'::jsonb, 'Find the best health insurance plans tailored to your needs and budget.'),
('insurance', 'Auto Insurance', 'Save Big on Car Insurance', 'Get free quotes from top providers', 'https://images.unsplash.com/photo-1449965408869-eaa3f722e40d?w=1200', 'https://example.com/auto', '["Geico","Progressive","Allstate"]'::jsonb, 'Compare auto insurance quotes and save hundreds per year.');
