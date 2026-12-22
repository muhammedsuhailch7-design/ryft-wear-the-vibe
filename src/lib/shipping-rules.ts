import { useMemo } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { Json } from '@/integrations/supabase/types';
import { DEFAULT_SHIPPING_RULES, validateShippingRules, type ShippingRules } from '@/lib/pricing';
import { useShop } from '@/store/shop';

// The database reads these same values when it prices an order (public.shipping_for), so what the
// cart shows and what the customer is charged cannot drift apart.
const KEY = 'shipping';

/** The shipping rules the storefront is currently showing. */
export function useShippingRules(): ShippingRules {
  const threshold = useShop((s) => s.storeSettings.freeShippingThreshold);
  const standard = useShop((s) => s.storeSettings.standardShippingFee);
  const express = useShop((s) => s.storeSettings.expressShippingFee);
  return useMemo(
    () => ({ freeShippingThreshold: threshold, standardShippingFee: standard, expressShippingFee: express }),
    [threshold, standard, express],
  );
}

export async function loadShippingRules(): Promise<void> {
  const { data, error } = await supabase.from('site_settings').select('value').eq('key', KEY).maybeSingle();
  if (error || !data || typeof data.value !== 'object' || data.value === null) return;
  const saved = data.value as Record<string, unknown>;
  const next: ShippingRules = {
    freeShippingThreshold: Number(saved.freeShippingThreshold ?? DEFAULT_SHIPPING_RULES.freeShippingThreshold),
    standardShippingFee: Number(saved.standardShippingFee ?? DEFAULT_SHIPPING_RULES.standardShippingFee),
    expressShippingFee: Number(saved.expressShippingFee ?? DEFAULT_SHIPPING_RULES.expressShippingFee),
  };
  if (validateShippingRules(next)) return;
  useShop.setState((s) => ({ storeSettings: { ...s.storeSettings, ...next } }));
}

/** Save the rules for everyone and for the database. Throws a readable Error on failure. */
export async function publishShippingRules(rules: ShippingRules): Promise<void> {
  const problem = validateShippingRules(rules);
  if (problem) throw new Error(problem);
  const { error } = await supabase
    .from('site_settings')
    .upsert({ key: KEY, value: rules as unknown as Json, updated_at: new Date().toISOString() });
  if (error) throw new Error(error.message || 'Could not save the shipping fees.');
}
