import type { CategoryTile } from '@/store/shop';
import { COLLECTIONS, type Product } from '@/data/products';

/** "Phone Cases & Straps" becomes "phone-cases-straps". */
export function slugify(name: string): string {
  return name
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

const RESERVED = new Set(['new-arrivals', 'sale', 'all']);

/** A URL segment no other category uses, and not one of the built-in collections. */
export function uniqueSlug(name: string, existing: Pick<CategoryTile, 'slug'>[]): string {
  const base = slugify(name) || 'category';
  const taken = new Set([...existing.map((c) => c.slug), ...RESERVED]);
  if (!taken.has(base)) return base;
  let n = 2;
  while (taken.has(`${base}-${n}`)) n += 1;
  return `${base}-${n}`;
}

/** Title and description for a /shop/<slug> page: a built-in collection or an admin category. */
export function collectionMeta(slug: string, tiles: CategoryTile[]): { title: string; description: string } | undefined {
  const tile = tiles.find((c) => c.slug === slug && c.active);
  if (tile) {
    return {
      title: tile.name,
      description: tile.blurb || COLLECTIONS[slug]?.description || `Shop ${tile.name.toLowerCase()} at Ryft.`,
    };
  }
  if (slug === 'new-arrivals' || slug === 'sale') return COLLECTIONS[slug];
  return undefined;
}

/** The tile's own image, or the first published product's picture in that category. */
export function tileImage(
  tile: Pick<CategoryTile, 'slug' | 'image'>,
  products: (Pick<Product, 'category' | 'images'> & { isPublished?: boolean })[],
): string {
  if (tile.image) return tile.image;
  const match = products.find(
    (p) => p.category === tile.slug && p.isPublished !== false && p.images?.[0],
  );
  return match?.images[0] ?? '';
}

/** Tiles from the store, plus the one the page loader already fetched if the store has not caught up. */
export function mergeTile(tiles: CategoryTile[], extra?: CategoryTile | null): CategoryTile[] {
  return extra && !tiles.some((c) => c.slug === extra.slug) ? [...tiles, extra] : tiles;
}
