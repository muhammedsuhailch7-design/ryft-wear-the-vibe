import { z } from 'zod';

export const adminUsernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9][a-z0-9_-]{2,31}$/, 'Use 3–32 letters, numbers, underscores or hyphens.');

export const adminEmailSchema = z.string().trim().toLowerCase().email('Enter a valid email address.');

export function adminEmail(username: string) {
  return `${adminUsernameSchema.parse(username)}@ryft-admin.local`;
}

export function resolveAdminIdentifier(identifier: string) {
  const trimmed = identifier.trim().toLowerCase();
  if (trimmed.includes('@')) {
    return adminEmailSchema.parse(trimmed);
  }
  return adminEmail(trimmed);
}
