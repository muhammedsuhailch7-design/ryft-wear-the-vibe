import { supabase } from '@/integrations/supabase/client';
import type { Product } from '@/data/products';
import type { CategoryTile } from '@/store/shop';

// Read-only lookups with the public key. They run in route loaders (server and browser), so the page
// can render real categories and products straight away. Any failure returns an empty result and the
// page falls back to the bundled data and the normal client-side load.

const TIMEOUT_MS = 2500;

function withTimeout<T>(work: PromiseLike<T>, fallback: T): Promise<T> {
  return Promise.race([
    Promise.resolve(work).catch(() => fallback),
    new Promise<T>((resolve) => setTimeout(() => resolve(fallback), TIMEOUT_MS)),
  ]);
}

export async function fetchPublicTiles(): Promise<CategoryTile[]> {
  return withTimeout(
    (async () => {
      const { data, error } = await supabase.from('site_settings').select('value').eq('key', 'homepage').maybeSingle();
      if (error || !data || typeof data.value !== 'object' || data.value === null) return [];
      const tiles = (data.value as { categoryTiles?: unknown }).categoryTiles;
      return Array.isArray(tiles) ? (tiles as CategoryTile[]) : [];
    })(),
    [],
  );
}

/** A published product saved from the admin, with its authoritative price and stock. */
export async function fetchPublicProduct(slug: string): Promise<{ product: Product; stock: number } | null> {
  return withTimeout(
    (async () => {
      const { data: detail, error } = await supabase
        .from('product_details')
        .select('id,data')
        .eq('data->>slug', slug)
        .maybeSingle();
      if (error || !detail) return null;
      const { data: row } = await supabase
        .from('catalog')
        .select('name,price,stock,published')
        .eq('id', detail.id)
        .maybeSingle();
      if (!row || !row.published) return null;
      const saved = detail.data as unknown as Partial<Product>;
      return { product: { ...saved, id: detail.id, name: row.name, price: row.price } as Product, stock: row.stock };
    })(),
    null,
  );
}

/** The live name, price and stock of a product, so the page renders the real price on first paint. */
export async function fetchLiveCatalogRow(id: string): Promise<{ name: string; price: number; stock: number } | null> {
  return withTimeout(
    (async () => {
      const { data, error } = await supabase.from('catalog').select('name,price,stock,published').eq('id', id).maybeSingle();
      if (error || !data || !data.published) return null;
      return { name: data.name, price: data.price, stock: data.stock };
    })(),
    null,
  );
}

/** Slugs of what the admin has published, for the sitemap. */
export async function fetchPublicSlugs(): Promise<{ products: string[]; categories: string[] }> {
  const [tiles, products] = await Promise.all([
    fetchPublicTiles(),
    withTimeout(
      (async () => {
        const [details, catalog] = await Promise.all([
          supabase.from('product_details').select('id,data').limit(1000),
          supabase.from('catalog').select('id').eq('published', true).limit(1000),
        ]);
        const live = new Set((catalog.data ?? []).map((r) => r.id));
        return (details.data ?? [])
          .filter((r) => live.has(r.id))
          .map((r) => (r.data as { slug?: string } | null)?.slug)
          .filter((s): s is string => typeof s === 'string' && s.length > 0);
      })(),
      [] as string[],
    ),
  ]);
  return { products, categories: tiles.filter((c) => c.active).map((c) => c.slug) };
}
