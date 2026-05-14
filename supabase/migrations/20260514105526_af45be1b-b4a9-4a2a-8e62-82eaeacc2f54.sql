-- Restore Supabase default grants on public tables so anon/authenticated
-- requests can pass through PostgREST and have RLS evaluated.
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.leads TO anon, authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.campaigns TO anon, authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.articles TO anon, authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.site_settings TO anon, authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_roles TO anon, authenticated, service_role;