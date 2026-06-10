
-- 1) Lock down SECURITY DEFINER function: only authenticated may execute
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated;

-- 2) Remove broad SELECT policy that enables listing of the public bucket.
-- Public file URLs still work without this policy.
DROP POLICY IF EXISTS "Public read campaign images" ON storage.objects;

-- 3) Replace permissive WITH CHECK (true) policies with validating ones
DROP POLICY IF EXISTS "Anyone can submit leads" ON public.leads;
CREATE POLICY "Anyone can submit leads"
  ON public.leads
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    email IS NOT NULL
    AND char_length(email) BETWEEN 3 AND 254
    AND email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'
    AND (name IS NULL OR char_length(name) <= 120)
    AND (source_slug IS NULL OR char_length(source_slug) <= 120)
  );

DROP POLICY IF EXISTS "Anyone can record a click" ON public.affiliate_clicks;
CREATE POLICY "Anyone can record a click"
  ON public.affiliate_clicks
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    destination_url IS NOT NULL
    AND char_length(destination_url) BETWEEN 1 AND 2048
    AND (category_slug   IS NULL OR char_length(category_slug)   <= 120)
    AND (article_slug    IS NULL OR char_length(article_slug)    <= 200)
    AND (cta_label       IS NULL OR char_length(cta_label)       <= 200)
    AND (placement       IS NULL OR char_length(placement)       <= 120)
    AND (referrer        IS NULL OR char_length(referrer)        <= 2048)
    AND (user_agent      IS NULL OR char_length(user_agent)      <= 1024)
    AND (utm_source      IS NULL OR char_length(utm_source)      <= 200)
    AND (utm_medium      IS NULL OR char_length(utm_medium)      <= 200)
    AND (utm_campaign    IS NULL OR char_length(utm_campaign)    <= 200)
    AND (utm_content     IS NULL OR char_length(utm_content)     <= 200)
    AND (utm_term        IS NULL OR char_length(utm_term)        <= 200)
  );
