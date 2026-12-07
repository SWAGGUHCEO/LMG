'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Chrome } from 'lucide-react';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';

export default function AuthPage() {
  const router = useRouter();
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
        setMessage('Account created. Confirm your email, then sign in.');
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
    const supabase = createClient();
    if (!supabase) {
      router.push('/dashboard');
      return;
    }

    setLoading(true);
    setError(null);
    const { error: oauthErr } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
    if (oauthErr) {
      setError(oauthErr.message);
      setLoading(false);
    }
  };

  return (
    <main className="mx-auto max-w-md px-4 py-12 sm:px-6">
      <Link
        href="/"
        className="mb-6 inline-flex items-center gap-2 text-xs font-semibold text-white hover:underline"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Home
      </Link>

      <div className="lmg-card p-6 sm:p-8">
        <h1 className="font-sans text-2xl font-bold text-ink">
          {authTab === 'signin' ? 'Sign In' : 'Create Account'}
        </h1>
        <p className="mt-1 text-sm text-muted">Manage events, payouts, and QR check-in.</p>

        {!configured && (
          <p className="mt-4 rounded-xl bg-pinksoft px-3.5 py-2.5 text-xs font-medium text-ink">
            Demo mode active — click below to preview the organizer dashboard.
          </p>
        )}

        <div className="mt-5 grid grid-cols-2 gap-1 rounded-full border-2 border-ink bg-pinksoft p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setAuthTab('signin')}
            className={`rounded-full py-2 transition-colors ${
              authTab === 'signin' ? 'bg-ink text-white' : 'text-ink'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => setAuthTab('signup')}
            className={`rounded-full py-2 transition-colors ${
              authTab === 'signup' ? 'bg-ink text-white' : 'text-ink'
            }`}
          >
            Sign Up
          </button>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={handleGoogleAuth}
          className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full border-2 border-ink bg-white px-4 py-2.5 text-xs font-semibold text-ink hover:bg-pinksoft"
        >
          <Chrome className="h-4 w-4 text-pinkbg" />
          Continue with Google
        </button>

        <form onSubmit={handleEmailAuth} className="mt-5 space-y-3.5">
          {authTab === 'signup' && (
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Name or collective"
              className="w-full rounded-xl border-2 border-ink/20 bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-zinc-400 focus:border-pinkbg focus:outline-none"
            />
          )}
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email"
            className="w-full rounded-xl border-2 border-ink/20 bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-zinc-400 focus:border-pinkbg focus:outline-none"
          />
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            className="w-full rounded-xl border-2 border-ink/20 bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-zinc-400 focus:border-pinkbg focus:outline-none"
          />

          {error && <p className="rounded-xl bg-pinksoft px-3 py-2 text-xs text-ink">{error}</p>}
          {message && (
            <p className="rounded-xl bg-pinksoft px-3 py-2 text-xs text-ink">{message}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-full border-2 border-ink bg-pinkbg px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-ink disabled:opacity-60"
          >
            {loading ? 'Loading...' : authTab === 'signin' ? 'Sign In' : 'Create Account'}
          </button>
        </form>
      </div>
    </main>
  );
}
