GRANT SELECT ON public.articles TO anon, authenticated;
GRANT SELECT ON public.campaigns TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.articles TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.campaigns TO authenticated;
GRANT ALL ON public.articles TO service_role;
GRANT ALL ON public.campaigns TO service_role;