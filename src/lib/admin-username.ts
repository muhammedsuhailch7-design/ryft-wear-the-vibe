import { z } from 'zod';

export const adminUsernameSchema = z.string().trim().toLowerCase().regex(/^[a-z0-9][a-z0-9_-]{2,31}$/, 'Use 3–32 letters, numbers, underscores or hyphens.');
export function adminEmail(username: string) {
  return `${adminUsernameSchema.parse(username)}@ryft-admin.local`;
}