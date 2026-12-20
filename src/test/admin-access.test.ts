import { describe, it, expect, vi } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';
import { readAdminAccess } from '@/lib/admin-access.server';

describe('store owner access', () => {
  function client(data: boolean | null, error: object | null = null) {
    const rpc = vi.fn().mockResolvedValue({ data, error });
    return { rpc, db: { rpc } as unknown as SupabaseClient<Database> };
  }
  it('allows only a database-confirmed admin for the authenticated account', async () => {
    const { db, rpc } = client(true);
    expect(await readAdminAccess(db, 'verified-user-id')).toBe(true);
    expect(rpc).toHaveBeenCalledWith('has_role', { _user_id: 'verified-user-id', _role: 'admin' });
  });
  it('denies a customer without an admin role', async () => {
    expect(await readAdminAccess(client(false).db, 'customer-id')).toBe(false);
  });
  it('does not grant access when the role check fails', async () => {
    await expect(readAdminAccess(client(true, { message: 'unavailable' }).db, 'user-id')).rejects.toThrow('Could not verify store owner access.');
  });
});