import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';

const updateCredentialsSchema = z.object({
  name: z.string().trim().max(100).optional(),
  phone: z.string().trim().max(30).optional(),
  newEmail: z.string().trim().toLowerCase().email('Enter a valid email address.').optional(),
  currentPassword: z.string().min(1, 'Current password is required.'),
  newPassword: z
    .string()
    .min(8, 'New password must be at least 8 characters.')
    .optional()
    .or(z.literal('')),
});

export const getAdminAccess = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { readAdminAccess } = await import('./admin-access.server');
    return readAdminAccess(context.supabase, context.userId);
  });

export const updateAdminCredentialsFn = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: z.infer<typeof updateCredentialsSchema>) => updateCredentialsSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { updateOwnerCredentials } = await import('./admin-access.server');
    return updateOwnerCredentials(context.supabase, context.userId, {
      name: data.name,
      phone: data.phone,
      newEmail: data.newEmail,
      currentPassword: data.currentPassword,
      newPassword: data.newPassword || undefined,
    });
  });
