import { supabase } from '@/integrations/supabase/client';
import type { Json } from '@/integrations/supabase/types';
import { useShop } from '@/store/shop';

const HOMEPAGE_KEY = 'homepage';

// Homepage content that the admin edits and every visitor sees.
const HOMEPAGE_FIELDS = [
  'announcement',
  'heroSlides',
  'categoryTiles',
  'homepageSections',
  'promoBanner',
  'trustStrip',
  'marqueeTexts',
  'instagramGallery',
  'instagramHandle',
  'newArrivalsMode',
  'newArrivalIds',
  'bestSellersMode',
  'bestSellerIds',
] as const;

// Refuse to store payloads that still hold embedded base64 images; those belong in Storage.
const MAX_BYTES = 400_000;

function pickHomepage(state: Record<string, unknown>) {
  return Object.fromEntries(HOMEPAGE_FIELDS.map((key) => [key, state[key]]));
}

/** Load the published homepage from Supabase into the shop store. Silent if nothing is published yet. */
export async function loadHomepageSettings(): Promise<void> {
  const { data, error } = await supabase
    .from('site_settings')
    .select('value')
    .eq('key', HOMEPAGE_KEY)
    .maybeSingle();
  if (error || !data || typeof data.value !== 'object' || data.value === null) return;
  const saved = data.value as Record<string, unknown>;
  const patch = Object.fromEntries(
    HOMEPAGE_FIELDS.filter((key) => saved[key] !== undefined).map((key) => [key, saved[key]]),
  );
  if (Object.keys(patch).length) useShop.setState(patch);
}

/** Save the current homepage content so all visitors see it. Throws a readable Error on failure. */
export async function publishHomepageSettings(): Promise<void> {
  const payload = pickHomepage(useShop.getState() as unknown as Record<string, unknown>);
  const size = JSON.stringify(payload).length;
  if (size > MAX_BYTES) {
    throw new Error('Some images are still embedded in the page. Re-upload them with the image uploader, then publish again.');
  }
  const { error } = await supabase
    .from('site_settings')
    .upsert({ key: HOMEPAGE_KEY, value: payload as unknown as Json, updated_at: new Date().toISOString() });
  if (error) throw new Error(error.message || 'Could not publish the homepage.');
}

// Store-wide text and contact details. Shipping fees and the free-shipping threshold are deliberately
// left out: checkout charges them from fixed rules in the database, so editing them here would make the
// cart show a different total from the one charged.
const STORE_KEY = 'store';
const STORE_FIELDS = [
  'storeName',
  'tagline',
  'addressLines',
  'phone',
  'whatsapp',
  'email',
  'instagram',
  'facebook',
  'youtube',
  'aboutText',
  'footerAbout',
  'copyrightText',
] as const;

export async function loadStoreSettings(): Promise<void> {
  const { data, error } = await supabase.from('site_settings').select('value').eq('key', STORE_KEY).maybeSingle();
  if (error || !data || typeof data.value !== 'object' || data.value === null) return;
  const saved = data.value as Record<string, unknown>;
  const patch = Object.fromEntries(STORE_FIELDS.filter((key) => saved[key] !== undefined).map((key) => [key, saved[key]]));
  if (Object.keys(patch).length) useShop.setState((s) => ({ storeSettings: { ...s.storeSettings, ...patch } }));
}

export async function publishStoreSettings(): Promise<void> {
  const settings = useShop.getState().storeSettings as unknown as Record<string, unknown>;
  const payload = Object.fromEntries(STORE_FIELDS.map((key) => [key, settings[key]]));
  const { error } = await supabase
    .from('site_settings')
    .upsert({ key: STORE_KEY, value: payload as unknown as Json, updated_at: new Date().toISOString() });
  if (error) throw new Error(error.message || 'Could not save the store settings.');
}
