import { describe, expect, it } from 'vitest';
import { adminEmail, resolveAdminIdentifier } from '@/lib/admin-username';
describe('owner usernames', () => {
  it('maps the same username consistently without a real inbox', () => {
    expect(adminEmail(' Admin ')).toBe('admin@ryft-admin.local');
  });
  it('rejects an email address as a username', () => {
    expect(() => adminEmail('admin@ryft.in')).toThrow();
  });
  it('rejects too-short usernames', () => {
    expect(() => adminEmail('ad')).toThrow();
  });
  it('resolves either an email identifier or username for /admin/login', () => {
    expect(resolveAdminIdentifier(' ryft@admin.in ')).toBe('ryft@admin.in');
    expect(resolveAdminIdentifier(' Admin ')).toBe('admin@ryft-admin.local');
    expect(() => resolveAdminIdentifier('bad@')).toThrow();
  });
});
