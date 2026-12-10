-- Dashboard click queries and sample inserts now run as the authenticated user.
-- Existing row-level policies continue to restrict reads to admins.
GRANT SELECT, INSERT ON public.affiliate_clicks TO authenticated;
