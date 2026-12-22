import { useEffect } from 'react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { loadCustomerAccount } from '@/lib/customer-account';
import { loadHomepageSettings } from '@/lib/site-settings';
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
    const { data: subscription } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        generation++;
        useShop.setState({ user: null, addresses: [], orders: [], favorites: [], accountReady: true });
      } else if (event === 'SIGNED_IN' || event === 'USER_UPDATED') {
        useShop.setState({ accountReady: false });
        window.setTimeout(() => void refresh(), 0);
      }
    });
    void Promise.resolve(useShop.persist.rehydrate()).then(async () => {
      useShop.setState({ hydrated: true });
      await refresh();
      void loadHomepageSettings().catch(() => undefined);
      const { data, error } = await supabase.from('catalog').select('id,name,price,stock,published').order('id').limit(100);
      if (!active || error || !data) return;
      useShop.setState(s => ({ products: s.products.map(p => {
        const live = data.find(row => row.id === p.id);
        return live ? { ...p, name: live.name, price: live.price, stock: live.stock, isPublished: live.published } : { ...p, isPublished: false };
      }) }));
    });
    return () => { active = false; generation++; subscription.subscription.unsubscribe(); };
  }, []);
  return null;
}
