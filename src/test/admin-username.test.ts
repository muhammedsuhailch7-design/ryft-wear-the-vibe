import { describe, expect, it } from 'vitest';
import { adminEmail } from '@/lib/admin-username';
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
});