import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';
import { supabaseAdmin } from '@/integrations/supabase/client.server';

export async function readAdminAccess(client: SupabaseClient<Database>, userId: string) {
  const { data, error } = await client.rpc('has_role', { _user_id: userId, _role: 'admin' });
  if (error) throw new Error('Could not verify store owner access.');
  return data === true;
}

export type UpdateOwnerCredentialsInput = {
  name?: string;
  phone?: string;
  newEmail?: string;
  currentPassword: string;
  newPassword?: string;
};

export async function updateOwnerCredentials(
  client: SupabaseClient<Database>,
  userId: string,
  input: UpdateOwnerCredentialsInput,
) {
  const isAdmin = await readAdminAccess(client, userId);
  if (!isAdmin) {
    throw new Error('Only an approved store owner can update admin credentials.');
  }

  const { data: userRes, error: lookupError } = await supabaseAdmin.auth.admin.getUserById(userId);
  if (lookupError || !userRes?.user?.email) {
    throw new Error('Could not load the current owner account.');
  }

  const currentEmail = userRes.user.email;
  const supabaseUrl = process.env['SUPABASE_URL'];
  const supabaseKey = process.env['SUPABASE_PUBLISHABLE_KEY'];
  if (!supabaseUrl || !supabaseKey) {
    throw new Error('Missing Supabase configuration on the server.');
  }

  // Verify the caller knows the existing password before updating login email or password.
  const verifyClient = createClient<Database>(supabaseUrl, supabaseKey, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
  });
  const { data: authCheck, error: authError } = await verifyClient.auth.signInWithPassword({
    email: currentEmail,
    password: input.currentPassword,
  });
  if (authError || authCheck.user?.id !== userId) {
    throw new Error('Current password is incorrect.');
  }

  const normalizedNewEmail = input.newEmail?.trim().toLowerCase();
  const nextEmail = normalizedNewEmail && normalizedNewEmail !== currentEmail.toLowerCase()
    ? normalizedNewEmail
    : undefined;
  const nextPassword = input.newPassword?.trim() || undefined;

  const existingMeta = (userRes.user.user_metadata ?? {}) as Record<string, unknown>;
  const nextMeta = {
    ...existingMeta,
    ...(input.name?.trim() ? { name: input.name.trim() } : {}),
    ...(input.phone?.trim() ? { phone: input.phone.trim() } : {}),
  };

  const { data: updatedUser, error: updateError } = await supabaseAdmin.auth.admin.updateUserById(
    userId,
    {
      ...(nextEmail ? { email: nextEmail, email_confirm: true } : {}),
      ...(nextPassword ? { password: nextPassword } : {}),
      user_metadata: nextMeta,
    },
  );
  if (updateError || !updatedUser.user) {
    throw new Error(updateError?.message || 'Could not update owner credentials.');
  }

  if (input.name?.trim() || input.phone?.trim()) {
    await supabaseAdmin
      .from('profiles')
      .update({
        ...(input.name?.trim() ? { name: input.name.trim() } : {}),
        ...(input.phone?.trim() ? { phone: input.phone.trim() } : {}),
      })
      .eq('id', userId);
  }

  return {
    email: updatedUser.user.email ?? currentEmail,
    name: (nextMeta['name'] as string | undefined) ?? '',
    phone: (nextMeta['phone'] as string | undefined) ?? '',
  };
}
