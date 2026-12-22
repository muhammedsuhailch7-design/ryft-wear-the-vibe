import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import type { Json } from '@/integrations/supabase/types';
import { useShop, type Coupon } from '@/store/shop';
import { publishHomepageSettings, publishStoreSettings } from '@/lib/site-settings';

// Embedded base64 images belong in Storage; refuse to save them inside a product row.
const MAX_PRODUCT_BYTES = 60_000;

function fail(action: string, error: unknown) {
  toast.error(`Could not ${action}`, {
    description: error instanceof Error ? error.message : 'Please try again.',
  });
}

/** Save products (by id) to the database. Shows an error toast and returns false on failure. */
export async function syncProducts(ids: string[]): Promise<boolean> {
  try {
    const products = useShop.getState().products.filter((p) => ids.includes(p.id));
    if (!products.length) return true;
    const catalog = products.map((p) => ({
      id: p.id,
      name: p.name,
      price: Math.round(p.price),
      stock: Math.max(0, Math.round(p.stock)),
      published: p.isPublished,
      colors: p.colors.map((c) => c.name),
      sizes: p.sizes ?? [],
    }));
    const details = products.map((p) => {
      const { stock: _stock, isPublished: _published, ...rest } = p;
      if (JSON.stringify(rest).length > MAX_PRODUCT_BYTES) {
        throw new Error(`"${p.name}" has an image that is not uploaded yet. Re-upload its images and save again.`);
      }
      return { id: p.id, data: rest as unknown as Json, updated_at: new Date().toISOString() };
    });
    const first = await supabase.from('catalog').upsert(catalog);
    if (first.error) throw new Error(first.error.message);
    const second = await supabase.from('product_details').upsert(details);
    if (second.error) throw new Error(second.error.message);
    return true;
  } catch (error) {
    fail('save the product', error);
    return false;
  }
}

export async function removeProducts(ids: string[]): Promise<boolean> {
  try {
    if (!ids.length) return true;
    const first = await supabase.from('product_details').delete().in('id', ids);
    if (first.error) throw new Error(first.error.message);
    const second = await supabase.from('catalog').delete().in('id', ids);
    if (second.error) throw new Error(second.error.message);
    return true;
  } catch (error) {
    fail('delete the product', error);
    return false;
  }
}

function couponRow(c: Coupon) {
  return {
    code: c.code,
    label: c.label,
    type: c.type,
    value: Math.round(c.value),
    min_order: Math.round(c.minOrder),
    expires_at: c.expiry ? new Date(c.expiry).toISOString() : null,
    active: c.active,
  };
}

export async function syncCoupon(code: string): Promise<boolean> {
  try {
    const coupon = useShop.getState().coupons.find((c) => c.code === code);
    if (!coupon) return true;
    const { error } = await supabase.from('coupons').upsert(couponRow(coupon));
    if (error) throw new Error(error.message);
    return true;
  } catch (error) {
    fail('save the coupon', error);
    return false;
  }
}

export async function removeCoupon(code: string): Promise<boolean> {
  try {
    const { error } = await supabase.from('coupons').delete().eq('code', code);
    if (error) throw new Error(error.message);
    return true;
  } catch (error) {
    fail('delete the coupon', error);
    return false;
  }
}

/** Replace the admin's coupon list with what is really in the database, including inactive ones. */
export async function loadAllCoupons(): Promise<void> {
  const { data, error } = await supabase.from('coupons').select('code,label,type,value,min_order,expires_at,active').order('code');
  if (error || !data) return;
  useShop.setState({
    coupons: data.map((row) => ({
      code: row.code,
      label: row.label || (row.type === 'percent' ? `${row.value}% off` : `₹${row.value} off`),
      type: row.type === 'percent' ? 'percent' : 'flat',
      value: row.value,
      minOrder: row.min_order,
      ...(row.expires_at ? { expiry: row.expires_at.slice(0, 10) } : {}),
      active: row.active,
    })),
  });
}

/** Category tiles are part of the homepage content, so saving them publishes the homepage. */
export async function syncCategories(): Promise<boolean> {
  try {
    await publishHomepageSettings();
    return true;
  } catch (error) {
    fail('save the categories', error);
    return false;
  }
}

export async function syncStoreSettings(): Promise<boolean> {
  try {
    await publishStoreSettings();
    return true;
  } catch (error) {
    fail('save the store settings', error);
    return false;
  }
}
