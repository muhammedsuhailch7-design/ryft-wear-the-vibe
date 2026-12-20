import { Link, useNavigate } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { ArrowRight, Mail, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { lovable } from '@/integrations/lovable';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { GoogleButton } from '@/components/auth/GoogleButton';
import { LogoImage } from '@/components/layout/Logo';
import { useShop } from '@/store/shop';

export function CustomerAuth({ signup = false }: { signup?: boolean }) {
  const navigate = useNavigate();
  const user = useShop(s => s.user);
  const ready = useShop(s => s.accountReady);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!ready || !user) return;
    const destination = sessionStorage.getItem('ryft-signin-next');
    sessionStorage.removeItem('ryft-signin-next');
    void navigate({ to: destination === '/checkout' ? '/checkout' : user.role === 'admin' ? '/admin' : '/profile' });
  }, [user, ready, navigate]);
  async function sendLink(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      const { error } = await supabase.auth.signInWithOtp({ email: email.trim().toLowerCase(), options: { shouldCreateUser: true, emailRedirectTo: `${window.location.origin}/login`, ...(signup ? { data: { name: name.trim(), phone: phone.trim() } } : {}) } });
      if (error) throw error;
      setSent(true);
    } catch (error) { toast.error(error instanceof Error ? error.message : 'Could not send your sign-in link.'); }
    finally { setBusy(false); }
  }
  async function signInGoogle() {
    setBusy(true);
    try {
      const result = await lovable.auth.signInWithOAuth('google', { redirect_uri: `${window.location.origin}/login` });
      if (result.error) throw result.error;
    } catch (error) { toast.error(error instanceof Error ? error.message : 'Google sign-in failed.'); }
    finally { setBusy(false); }
  }
  return <div className="container-page flex justify-center py-10 md:py-16"><div className="w-full max-w-md">
    <Link to="/" className="block"><LogoImage className="mx-auto h-12 w-auto" /></Link>
    <h1 className="mt-6 text-center font-display-italic text-3xl text-secondary">{signup ? 'Join the RYFT Crew' : 'Customer Login'}</h1>
    {sent ? <div className="mt-8 text-center"><CheckCircle2 className="mx-auto size-10 text-primary" /><h2 className="mt-4 text-xl font-semibold">Check your inbox</h2><p className="mt-2 break-words text-sm text-muted-foreground">Open the secure sign-in link sent to {email}. Your account is ready after you confirm your email.</p><Button variant="outline" className="mt-6" onClick={() => setSent(false)}>Use another email</Button></div> : <div className="mt-8 space-y-6">
      <GoogleButton onClick={() => void signInGoogle()} disabled={busy} />
      <div className="flex items-center gap-3 text-xs text-muted-foreground"><span className="flex-1 border-t" />OR<span className="flex-1 border-t" /></div>
      <form onSubmit={sendLink} className="space-y-4">
        {signup && <><div><Label htmlFor="customer-name">Full name</Label><Input id="customer-name" autoComplete="name" value={name} onChange={e => setName(e.target.value)} required className="mt-1" /></div><div><Label htmlFor="customer-phone">Phone number (optional)</Label><Input id="customer-phone" type="tel" autoComplete="tel" value={phone} onChange={e => setPhone(e.target.value)} className="mt-1" /></div></>}
        <div><Label htmlFor="customer-email">Email address</Label><Input id="customer-email" type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" className="mt-1" /></div>
        <Button type="submit" disabled={busy} className="h-11 w-full"><Mail className="size-4" />{busy ? 'Please wait…' : 'Email me a sign-in link'}<ArrowRight className="size-4" /></Button>
      </form>
      <p className="text-center text-xs text-muted-foreground">{signup ? 'Already have an account? ' : 'New to RYFT? '}<Link to={signup ? '/login' : '/signup'} className="font-semibold text-primary">{signup ? 'Log in' : 'Create an account'}</Link></p>
    </div>}
  </div></div>;
}
