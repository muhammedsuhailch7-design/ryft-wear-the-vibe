import { supabase } from '@/integrations/supabase/client';
import { useShop, type ExtendedProduct } from '@/store/shop';

/**
 * Load the live catalog into the shop store.
 * product_details holds the rich fields (images, description, category...); catalog holds the
 * authoritative price, stock and published flag that checkout validates against.
 * Admins also receive unpublished rows through their own policy, so this one call serves both sides.
 */
export async function loadCatalog(): Promise<void> {
  const [details, catalog] = await Promise.all([
    supabase.from('product_details').select('id,data').limit(1000),
    supabase.from('catalog').select('id,name,price,stock,published').order('id').limit(1000),
  ]);
  if (catalog.error || !catalog.data) return;
  const detailRows = details.error ? [] : (details.data ?? []);
  useShop.setState((state) => {
    const byId = new Map(state.products.map((p) => [p.id, p]));
    for (const row of detailRows) {
      const saved = row.data as unknown as Partial<ExtendedProduct>;
      byId.set(row.id, { ...(byId.get(row.id) ?? {}), ...saved, id: row.id } as ExtendedProduct);
    }
    const live = new Map(catalog.data.map((row) => [row.id, row]));
    const products = [...byId.values()].map((p) => {
      const row = live.get(p.id);
      return row
        ? { ...p, name: row.name, price: row.price, stock: row.stock, isPublished: row.published }
        : { ...p, isPublished: false };
    });
    return { products };
  });
}
