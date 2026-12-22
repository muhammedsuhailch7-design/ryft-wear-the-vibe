-- Admin management of products and coupons. Run once in Supabase > SQL Editor. Safe to re-run.
-- Requires 0002 (has_role) and 0004 (site_settings) to have been applied.

-- 1. Rich product details (images, description, category...). Public read, admin-only write.
--    Price, stock and published status stay in public.catalog, which checkout validates against.
CREATE TABLE IF NOT EXISTS public.product_details (
  id text PRIMARY KEY,
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.product_details ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.product_details TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.product_details TO authenticated;
GRANT ALL ON public.product_details TO service_role;

DROP POLICY IF EXISTS product_details_read ON public.product_details;
CREATE POLICY product_details_read ON public.product_details FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS product_details_admin_insert ON public.product_details;
CREATE POLICY product_details_admin_insert ON public.product_details FOR INSERT TO authenticated
  WITH CHECK (public.has_role((SELECT auth.uid()), 'admin'));
DROP POLICY IF EXISTS product_details_admin_update ON public.product_details;
CREATE POLICY product_details_admin_update ON public.product_details FOR UPDATE TO authenticated
  USING (public.has_role((SELECT auth.uid()), 'admin'))
  WITH CHECK (public.has_role((SELECT auth.uid()), 'admin'));
DROP POLICY IF EXISTS product_details_admin_delete ON public.product_details;
CREATE POLICY product_details_admin_delete ON public.product_details FOR DELETE TO authenticated
  USING (public.has_role((SELECT auth.uid()), 'admin'));

-- 2. Catalog: admins can see unpublished rows and add, change or remove products.
GRANT INSERT, UPDATE, DELETE ON public.catalog TO authenticated;
DROP POLICY IF EXISTS catalog_admin_read ON public.catalog;
CREATE POLICY catalog_admin_read ON public.catalog FOR SELECT TO authenticated
  USING (public.has_role((SELECT auth.uid()), 'admin'));
DROP POLICY IF EXISTS catalog_admin_insert ON public.catalog;
CREATE POLICY catalog_admin_insert ON public.catalog FOR INSERT TO authenticated
  WITH CHECK (public.has_role((SELECT auth.uid()), 'admin'));
DROP POLICY IF EXISTS catalog_admin_update ON public.catalog;
CREATE POLICY catalog_admin_update ON public.catalog FOR UPDATE TO authenticated
  USING (public.has_role((SELECT auth.uid()), 'admin'))
  WITH CHECK (public.has_role((SELECT auth.uid()), 'admin'));
DROP POLICY IF EXISTS catalog_admin_delete ON public.catalog;
CREATE POLICY catalog_admin_delete ON public.catalog FOR DELETE TO authenticated
  USING (public.has_role((SELECT auth.uid()), 'admin'));

-- 3. Coupons: admins can see inactive coupons and manage them. Add a display label.
ALTER TABLE public.coupons ADD COLUMN IF NOT EXISTS label text NOT NULL DEFAULT '';
GRANT INSERT, UPDATE, DELETE ON public.coupons TO authenticated;
DROP POLICY IF EXISTS coupons_admin_read ON public.coupons;
CREATE POLICY coupons_admin_read ON public.coupons FOR SELECT TO authenticated
  USING (public.has_role((SELECT auth.uid()), 'admin'));
DROP POLICY IF EXISTS coupons_admin_insert ON public.coupons;
CREATE POLICY coupons_admin_insert ON public.coupons FOR INSERT TO authenticated
  WITH CHECK (public.has_role((SELECT auth.uid()), 'admin'));
DROP POLICY IF EXISTS coupons_admin_update ON public.coupons;
CREATE POLICY coupons_admin_update ON public.coupons FOR UPDATE TO authenticated
  USING (public.has_role((SELECT auth.uid()), 'admin'))
  WITH CHECK (public.has_role((SELECT auth.uid()), 'admin'));
DROP POLICY IF EXISTS coupons_admin_delete ON public.coupons;
CREATE POLICY coupons_admin_delete ON public.coupons FOR DELETE TO authenticated
  USING (public.has_role((SELECT auth.uid()), 'admin'));
