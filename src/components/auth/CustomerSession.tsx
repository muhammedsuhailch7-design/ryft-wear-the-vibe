import { useEffect } from 'react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { loadCustomerAccount } from '@/lib/customer-account';
import { loadHomepageSettings, loadStoreSettings } from '@/lib/site-settings';
import { loadCatalog } from '@/lib/catalog-sync';
import { loadShippingRules } from '@/lib/shipping-rules';
import { isPreviewFrame, startPreviewListener } from '@/lib/homepage-preview';
import { useShop } from '@/store/shop';

export function CustomerSession() {
  useEffect(() => {
    let active = true;
    let generation = 0;
    const refresh = async () => {
      const current = ++generation;
      try {
        const account = await loadCustomerAccount();
        if (!active || current !== generation) return;
        if (account) useShop.setState({ ...account, accountReady: true });
        else useShop.setState({ user: null, addresses: [], orders: [], accountReady: true });
      } catch {
        if (active && current === generation) {
          useShop.setState({ user: null, addresses: [], orders: [], accountReady: true });
          toast.error('Could not load your account. Please refresh and try again.');
        }
      }
    };
    const { data: subscription } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') {
        generation++;
        useShop.setState({ user: null, addresses: [], orders: [], favorites: [], accountReady: true });
      } else if (event === 'SIGNED_IN' && session?.user.id && session.user.id === useShop.getState().user?.id) {
        // The same person signing in again (another tab or frame announced it): nothing to reload.
      } else if (event === 'SIGNED_IN' || event === 'USER_UPDATED') {
        useShop.setState({ accountReady: false });
        window.setTimeout(() => void refresh(), 0);
      }
    });
    // In the admin's preview frame, show the editor's draft instead of the published homepage.
    const preview = isPreviewFrame();
    const stopPreview = preview ? startPreviewListener() : undefined;
    void Promise.resolve(useShop.persist.rehydrate()).then(async () => {
      useShop.setState({ hydrated: true });
      await refresh();
      if (!active) return;
      const giveUp = window.setTimeout(() => useShop.setState({ catalogReady: true }), 6000);
      await Promise.all([
        preview ? Promise.resolve() : loadHomepageSettings().catch(() => undefined),
        loadStoreSettings().catch(() => undefined),
        loadShippingRules().catch(() => undefined),
        loadCatalog().catch(() => undefined),
      ]);
      window.clearTimeout(giveUp);
      if (active) useShop.setState({ catalogReady: true });
    });
    return () => { active = false; generation++; stopPreview?.(); subscription.subscription.unsubscribe(); };
  }, []);
  return null;
}
