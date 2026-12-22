import { describe, expect, it } from 'vitest';
import { collectionMeta, mergeTile, slugify, tileImage, uniqueSlug } from '@/lib/categories';
import type { CategoryTile } from '@/store/shop';

const tile = (slug: string, name: string, active = true): CategoryTile => ({
  id: slug, slug, name, image: '', blurb: '', visibleInMenu: true, active,
});

describe('category slugs', () => {
  it('turns a name into a URL segment', () => {
    expect(slugify('Phone Cases & Straps')).toBe('phone-cases-straps');
    expect(slugify('  Café   Mugs ')).toBe('cafe-mugs');
  });

  it('never reuses an existing or reserved slug', () => {
    const tiles = [tile('belts', 'Belts'), tile('belts-2', 'Belts 2')];
    expect(uniqueSlug('Bracelets', tiles)).toBe('bracelets');
    expect(uniqueSlug('Belts', tiles)).toBe('belts-3');
    expect(uniqueSlug('Sale', tiles)).toBe('sale-2');
    expect(uniqueSlug('!!!', tiles)).toBe('category');
  });
});

describe('collection pages', () => {
  it('knows admin categories, built-in collections and nothing else', () => {
    const tiles = [tile('bracelets', 'Bracelets'), tile('old', 'Old', false)];
    expect(collectionMeta('bracelets', tiles)?.title).toBe('Bracelets');
    expect(collectionMeta('sale', tiles)?.title).toBe('Sale');
    expect(collectionMeta('old', tiles)).toBeUndefined();
    expect(collectionMeta('missing', tiles)).toBeUndefined();
  });
});

describe('category tile images', () => {
  const products = [
    { category: 'bracelets', images: ['/hidden.jpg'], isPublished: false },
    { category: 'bracelets', images: ['/bead.jpg'], isPublished: true },
  ];
  it('uses its own image, else the first published product picture', () => {
    expect(tileImage({ slug: 'bracelets', image: '/tile.jpg' }, products)).toBe('/tile.jpg');
    expect(tileImage({ slug: 'bracelets', image: '' }, products)).toBe('/bead.jpg');
    expect(tileImage({ slug: 'rings', image: '' }, products)).toBe('');
    // an explicit choice wins, and falls back to the other source when it has nothing
    expect(tileImage({ slug: 'bracelets', image: '/tile.jpg', imageSource: 'product' }, products)).toBe('/bead.jpg');
    expect(tileImage({ slug: 'bracelets', image: '/tile.jpg', imageSource: 'upload' }, products)).toBe('/tile.jpg');
    expect(tileImage({ slug: 'bracelets', image: '', imageSource: 'upload' }, products)).toBe('/bead.jpg');
    expect(tileImage({ slug: 'rings', image: '/tile.jpg', imageSource: 'product' }, products)).toBe('/tile.jpg');
  });
  it('adds the loader category only when the store lacks it', () => {
    const a = tile('belts', 'Belts');
    const b = tile('rings', 'Rings');
    expect(mergeTile([a], b)).toEqual([a, b]);
    expect(mergeTile([a, b], b)).toEqual([a, b]);
    expect(mergeTile([a], null)).toEqual([a]);
  });
});
