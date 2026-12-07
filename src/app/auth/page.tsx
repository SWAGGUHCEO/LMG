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
        className="mb-6 inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-silver hover:text-white"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Home
      </Link>

      <div className="hardware-panel rounded-2xl p-6 sm:p-8">
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-lemon">
          LEMON ORGANIZER ACCESS
        </p>
        <h1 className="mt-2 font-sans text-2xl font-semibold text-white">
          {authTab === 'signin' ? 'Sign In to Control Room' : 'Create Organizer Account'}
        </h1>
        <p className="mt-1 text-xs text-silver">
          Launch event drops, connect Stripe Express payouts, and scan QR passes at the door.
        </p>

        {!configured && (
          <div className="mt-4 rounded-lg border border-cyan/40 bg-cyan/10 p-3 font-mono text-[11px] text-cyan">
            Supabase keys not configured in <code>.env.local</code> yet. You can preview the full
            dashboard immediately in Demo Mode.
          </div>
        )}

        {/* Mode Tabs */}
        <div className="mt-5 grid grid-cols-2 gap-1 rounded-lg border border-hairline bg-matte p-1 font-mono text-xs">
          <button
            type="button"
            onClick={() => {
              playSound('click');
              setAuthTab('signin');
            }}
            className={`rounded py-2 uppercase tracking-wider transition-colors ${
              authTab === 'signin' ? 'bg-lemon font-bold text-matte' : 'text-silver hover:text-white'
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
            className={`rounded py-2 uppercase tracking-wider transition-colors ${
              authTab === 'signup' ? 'bg-lemon font-bold text-matte' : 'text-silver hover:text-white'
            }`}
          >
            Create Account
          </button>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={handleGoogleAuth}
          className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-hairline bg-matte px-4 py-2.5 font-mono text-xs font-medium uppercase tracking-wider text-white transition-colors hover:border-zinc-500"
        >
          <Chrome className="h-4 w-4 text-lemon" />
          <span>Continue with Google</span>
        </button>

        <div className="my-5 flex items-center gap-3 font-mono text-[10px] uppercase tracking-widest text-zinc-600">
          <span className="h-px flex-1 bg-hairline" />
          <span>OR EMAIL</span>
          <span className="h-px flex-1 bg-hairline" />
        </div>

        <form onSubmit={handleEmailAuth} className="space-y-4">
          {authTab === 'signup' && (
            <div>
              <label className="mb-1 block font-mono text-[10px] uppercase tracking-widest text-silver">
                Full Name / Collective
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Lemon Presents"
                className="w-full rounded border border-hairline bg-matte px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:border-lemon focus:outline-none"
              />
            </div>
          )}

          <div>
            <label className="mb-1 block font-mono text-[10px] uppercase tracking-widest text-silver">
              Email
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-zinc-500" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@domain.com"
                className="w-full rounded border border-hairline bg-matte py-2.5 pl-9 pr-3 text-sm text-white placeholder:text-zinc-600 focus:border-lemon focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block font-mono text-[10px] uppercase tracking-widest text-silver">
              Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-zinc-500" />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded border border-hairline bg-matte py-2.5 pl-9 pr-3 text-sm text-white placeholder:text-zinc-600 focus:border-lemon focus:outline-none"
              />
            </div>
          </div>

          {error && (
            <p className="rounded border border-red-500/40 bg-red-500/10 px-3 py-2 font-mono text-xs text-red-400">
              {error}
            </p>
          )}
          {message && (
            <p className="rounded border border-lemon/40 bg-lemon/10 px-3 py-2 font-mono text-xs text-lemon">
              {message}
            </p>
          )}

          <motion.button
            type="submit"
            disabled={loading}
            whileTap={{ scale: 0.97 }}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-lemon px-4 py-3 font-mono text-xs font-bold uppercase tracking-wider text-matte hover:shadow-lemon-glow disabled:opacity-60"
          >
            <span>
              {loading
                ? 'AUTHENTICATING...'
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
