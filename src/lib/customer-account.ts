import { supabase } from '@/integrations/supabase/client';
import type { Json } from '@/integrations/supabase/types';
import type { Address, Order, User } from '@/store/shop';
import { estimatedDelivery } from '@/lib/pricing';

export async function loadCustomerAccount() {
  const { data: auth, error: authError } = await supabase.auth.getUser();
  if (authError || !auth.user) return null;
  const id = auth.user.id;
  const [profile, addresses, orders, adminRole] = await Promise.all([
    supabase.from('profiles').select('id,name,phone,avatar,favorites,created_at').eq('id', id).single(),
    supabase.from('addresses').select('id,data').eq('user_id', id).order('created_at', { ascending: false }).limit(100),
    supabase.from('orders').select('id,data,created_at').eq('user_id', id).order('created_at', { ascending: false }).limit(100),
    supabase.rpc('has_role', { _user_id: id, _role: 'admin' }),
  ]);
  const error = profile.error ?? addresses.error ?? orders.error;
  if (error) throw new Error(error.message);
  const p = profile.data;
  if (!p) throw new Error('Your profile could not be loaded.');
  const user: User = { id, name: p.name || auth.user.email?.split('@')[0] || 'RYFT Customer', email: auth.user.email || '', phone: p.phone, role: !adminRole.error && adminRole.data === true ? 'admin' : 'customer', createdAt: p.created_at, ...(p.avatar ? { avatar: p.avatar } : {}) };
  return { user, favorites: p.favorites, addresses: (addresses.data ?? []).map(a => ({ ...(a.data as unknown as Omit<Address, 'id'>), id: a.id })), orders: (orders.data ?? []).map(o => { const order = o.data as unknown as Order; const eta = estimatedDelivery(new Date(o.created_at), order.deliveryMethod); return { ...order, id: o.id, createdAt: o.created_at, etaFrom: eta.from.toISOString(), etaTo: eta.to.toISOString() }; }) };
}

export async function saveCustomerProfile(id: string, patch: Partial<User>) {
  const { error } = await supabase.from('profiles').update({ ...(patch.name !== undefined ? { name: patch.name } : {}), ...(patch.phone !== undefined ? { phone: patch.phone } : {}) }).eq('id', id);
  if (error) throw new Error(error.message);
}
export async function saveCustomerAddress(userId: string, address: Omit<Address, 'id'> & { id?: string }) {
  const { id, ...data } = address;
  const json = data as unknown as NonNullable<Json>;
  const query = id ? supabase.from('addresses').update({ data: json }).eq('id', id).eq('user_id', userId) : supabase.from('addresses').insert({ user_id: userId, data: json });
  const { data: saved, error } = await query.select('id').single();
  if (error) throw new Error(error.message);
  return { ...data, id: saved.id };
}
export async function deleteCustomerAddress(id: string) {
  const { error } = await supabase.from('addresses').delete().eq('id', id);
  if (error) throw new Error(error.message);
}
export async function saveCustomerFavorites(id: string, favorites: string[]) {
  const { error } = await supabase.from('profiles').update({ favorites }).eq('id', id);
  if (error) throw new Error(error.message);
}
