'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { ArrowRight, Chrome, Mail, Lock, ArrowLeft } from 'lucide-react';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';
import { useSystem } from '@/components/providers/SystemProvider';

export default function AuthPage() {
  const router = useRouter();
  const { playSound } = useSystem();
  const configured = isSupabaseConfigured();

  const [authTab, setAuthTab] = useState<'signin' | 'signup'>('signin');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    playSound('click');

    const supabase = createClient();
    if (!supabase) {
      router.push('/dashboard');
      return;
    }

    setLoading(true);
    try {
      if (authTab === 'signup') {
        const { error: signUpErr } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: fullName },
            emailRedirectTo: `${window.location.origin}/auth/callback`,
          },
        });
        if (signUpErr) throw signUpErr;
        setMessage('Account created. Check your inbox to confirm your email, then sign in.');
      } else {
        const { error: signInErr } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (signInErr) throw signInErr;
        router.push('/dashboard');
        router.refresh();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleAuth = async () => {
    playSound('click');
    const supabase = createClient();
    if (!supabase) {
      router.push('/dashboard');
      return;
    }

    setLoading(true);
    setError(null);
    const { error: oauthErr } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    if (oauthErr) {
      setError(oauthErr.message);
      setLoading(false);
    }
  };

  return (
    <main className="mx-auto max-w-md px-4 pt-12 sm:px-6">
      <Link
        href="/"
        className="mb-6 inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-stone hover:text-ink"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Home
      </Link>

      <div className="te-panel rounded-3xl p-6 sm:p-8">
        <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-cobalt">
          ORGANIZER ACCESS
        </p>
        <h1 className="mt-2 font-sans text-2xl font-semibold text-ink">
          {authTab === 'signin' ? 'Sign In to Dashboard' : 'Create Organizer Account'}
        </h1>
        <p className="mt-1 text-xs text-stone">
          Launch event drops, connect Stripe Express payouts, and scan QR passes at the door.
        </p>

        {!configured && (
          <div className="mt-4 rounded-xl border border-cobalt/30 bg-cobalt/5 p-3 font-mono text-[11px] text-cobalt">
            Supabase keys not configured in <code>.env.local</code> yet. Preview the dashboard in
            Demo Mode immediately.
          </div>
        )}

        <div className="te-recessed mt-5 grid grid-cols-2 gap-1 rounded-xl p-1 font-mono text-xs">
          <button
            type="button"
            onClick={() => {
              playSound('click');
              setAuthTab('signin');
            }}
            className={`rounded-lg py-2 uppercase tracking-wider transition-all ${
              authTab === 'signin'
                ? 'bg-paper font-semibold text-ink shadow-keycap'
                : 'text-stone hover:text-ink'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              playSound('click');
              setAuthTab('signup');
            }}
            className={`rounded-lg py-2 uppercase tracking-wider transition-all ${
              authTab === 'signup'
                ? 'bg-paper font-semibold text-ink shadow-keycap'
                : 'text-stone hover:text-ink'
            }`}
          >
            Create Account
          </button>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={handleGoogleAuth}
          className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full border border-groove bg-chalk px-4 py-2.5 text-xs font-medium text-ink transition-colors hover:border-ink"
        >
          <Chrome className="h-4 w-4 text-cobalt" />
          <span>Continue with Google</span>
        </button>

        <div className="my-5 flex items-center gap-3 font-mono text-[10px] uppercase tracking-widest text-stone">
          <span className="h-px flex-1 bg-groove" />
          <span>OR EMAIL</span>
          <span className="h-px flex-1 bg-groove" />
        </div>

        <form onSubmit={handleEmailAuth} className="space-y-4">
          {authTab === 'signup' && (
            <div>
              <label className="mb-1 block font-mono text-[10px] font-medium uppercase tracking-widest text-stone">
                Full Name / Collective
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Lemon Presents"
                className="w-full rounded-xl border border-groove bg-chalk px-3.5 py-2.5 text-sm text-ink placeholder:text-stone/60 focus:border-ink focus:bg-paper focus:outline-none"
              />
            </div>
          )}

          <div>
            <label className="mb-1 block font-mono text-[10px] font-medium uppercase tracking-widest text-stone">
              Email
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-stone" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@domain.com"
                className="w-full rounded-xl border border-groove bg-chalk py-2.5 pl-9 pr-3 text-sm text-ink placeholder:text-stone/60 focus:border-ink focus:bg-paper focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block font-mono text-[10px] font-medium uppercase tracking-widest text-stone">
              Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-stone" />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-groove bg-chalk py-2.5 pl-9 pr-3 text-sm text-ink placeholder:text-stone/60 focus:border-ink focus:bg-paper focus:outline-none"
              />
            </div>
          </div>

          {error && (
            <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </p>
          )}
          {message && (
            <p className="rounded-xl border border-cobalt/30 bg-cobalt/5 px-3 py-2 text-xs text-cobalt">
              {message}
            </p>
          )}

          <motion.button
            type="submit"
            disabled={loading}
            whileTap={{ scale: 0.97 }}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-ink px-4 py-3 text-xs font-medium text-paper transition-colors hover:bg-cobalt disabled:opacity-60"
          >
            <span>
              {loading
                ? 'Authenticating...'
                : authTab === 'signin'
                  ? 'Enter Dashboard'
                  : 'Create Account'}
            </span>
            <ArrowRight className="h-4 w-4" />
          </motion.button>
        </form>
      </div>
    </main>
  );
}
