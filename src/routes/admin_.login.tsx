import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { resolveAdminIdentifier } from '@/lib/admin-username';
import { useShop } from '@/store/shop';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export const Route = createFileRoute('/admin_/login')({
  staticData: { sitemap: false },
  head: () => ({ meta: [
    { title: 'Store Owner Sign-in — RYFT' },
    { name: 'description', content: 'Sign in to RYFT with your approved store owner username and password.' },
    { name: 'robots', content: 'noindex, nofollow' },
    { property: 'og:title', content: 'Store Owner Sign-in — RYFT' },
    { property: 'og:description', content: 'Secure store owner sign-in for RYFT.' },
    { property: 'og:type', content: 'website' },
    { name: 'twitter:card', content: 'summary_large_image' },
  ] }),
  component: AdminSignIn,
});

function AdminSignIn() {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [create, setCreate] = useState(false);
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState(false);
  const user = useShop(s => s.user);
  const ready = useShop(s => s.accountReady);
  const navigate = useNavigate();
  useEffect(() => {
    if (ready && user?.role === 'admin') void navigate({ to: '/admin', replace: true });
  }, [ready, user, navigate]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      const email = resolveAdminIdentifier(identifier);
      if (create && password.length < 12) throw new Error('Choose a password with at least 12 characters.');
      const result = create
        ? await supabase.auth.signUp({ email, password, options: { data: { name: 'RYFT Store Owner' } } })
        : await supabase.auth.signInWithPassword({ email, password });
      if (result.error) throw result.error;
      if (create && !result.data.session) throw new Error('Username account activation is unavailable. Please contact the store owner.');
      setPassword('');
      setCreated(create);
      toast.success(create ? 'Account created. Owner approval is still required.' : 'Signed in. Checking owner access.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not sign in.');
    } finally { setBusy(false); }
  }
  return <main className="min-h-screen bg-background px-4 py-16"><div className="mx-auto max-w-md rounded-sm border bg-card p-6">
    <h1 className="font-display-italic text-3xl text-secondary">Store Owner Sign-in</h1>
    <p className="mt-3 text-sm text-muted-foreground">Use your store owner email or username and password.</p>
    {(created || (ready && user && user.role !== 'admin')) && <p role="status" className="mt-4 rounded-sm border p-3 text-sm">Your account needs owner approval before it can access the admin area. Creating an account does not grant admin permissions.</p>}
    <form onSubmit={submit} className="mt-6 space-y-4">
      <div><Label htmlFor="owner-username">Email or Username</Label><Input id="owner-username" autoComplete="username" placeholder="ryft@admin.in or admin" value={identifier} onChange={e => setIdentifier(e.target.value)} required className="mt-1" /></div>
      <div><Label htmlFor="owner-password">Password</Label><Input id="owner-password" type="password" autoComplete={create ? 'new-password' : 'current-password'} value={password} onChange={e => setPassword(e.target.value)} minLength={create ? 12 : 1} required className="mt-1" /></div>
      <Button type="submit" disabled={busy} className="w-full">{busy ? 'Please wait…' : create ? 'Create username account' : 'Sign in as owner'}</Button>
    </form>
    <Button type="button" variant="link" className="mt-3" disabled={busy} onClick={() => setCreate(!create)}>{create ? 'Already have an account? Sign in' : 'First time? Create username account'}</Button>
    <p className="mt-4 text-xs text-muted-foreground">Keep your password somewhere safe. Store Settings sample credentials are not valid here.</p>
    <Link to="/" className="mt-6 block text-sm text-primary">Return to Storefront</Link>
  </div></main>;
}