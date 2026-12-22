-- Admin-managed storefront settings (homepage content) and image storage.
-- Run once in Supabase > SQL Editor. Safe to re-run.

-- 1. Site settings: public read, admin-only write.
CREATE TABLE IF NOT EXISTS public.site_settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.site_settings TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.site_settings TO authenticated;
GRANT ALL ON public.site_settings TO service_role;

DROP POLICY IF EXISTS site_settings_read ON public.site_settings;
CREATE POLICY site_settings_read ON public.site_settings FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS site_settings_admin_insert ON public.site_settings;
CREATE POLICY site_settings_admin_insert ON public.site_settings FOR INSERT TO authenticated
  WITH CHECK (public.has_role((SELECT auth.uid()), 'admin'));
DROP POLICY IF EXISTS site_settings_admin_update ON public.site_settings;
CREATE POLICY site_settings_admin_update ON public.site_settings FOR UPDATE TO authenticated
  USING (public.has_role((SELECT auth.uid()), 'admin'))
  WITH CHECK (public.has_role((SELECT auth.uid()), 'admin'));
DROP POLICY IF EXISTS site_settings_admin_delete ON public.site_settings;
CREATE POLICY site_settings_admin_delete ON public.site_settings FOR DELETE TO authenticated
  USING (public.has_role((SELECT auth.uid()), 'admin'));

-- 2. Public image bucket; only admins may upload, change or delete files.
INSERT INTO storage.buckets (id, name, public) VALUES ('site-images', 'site-images', true)
  ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS site_images_admin_insert ON storage.objects;
CREATE POLICY site_images_admin_insert ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'site-images' AND public.has_role((SELECT auth.uid()), 'admin'));
DROP POLICY IF EXISTS site_images_admin_update ON storage.objects;
CREATE POLICY site_images_admin_update ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'site-images' AND public.has_role((SELECT auth.uid()), 'admin'));
DROP POLICY IF EXISTS site_images_admin_delete ON storage.objects;
CREATE POLICY site_images_admin_delete ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'site-images' AND public.has_role((SELECT auth.uid()), 'admin'));

-- 3. Let admins read every order (for the admin dashboard and orders list).
DROP POLICY IF EXISTS orders_admin_read ON public.orders;
CREATE POLICY orders_admin_read ON public.orders FOR SELECT TO authenticated
  USING (public.has_role((SELECT auth.uid()), 'admin'));

-- 4. Let admins update order progress (status, courier, tracking) stored in orders.data.
GRANT UPDATE (data) ON public.orders TO authenticated;
DROP POLICY IF EXISTS orders_admin_update ON public.orders;
CREATE POLICY orders_admin_update ON public.orders FOR UPDATE TO authenticated
  USING (public.has_role((SELECT auth.uid()), 'admin'))
  WITH CHECK (public.has_role((SELECT auth.uid()), 'admin'));
