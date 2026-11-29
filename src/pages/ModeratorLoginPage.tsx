import { AlertCircle, Lock, LogOut, ShieldCheck } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { isSupabaseConfigured } from '../lib/supabase';

export function ModeratorLoginPage() {
  const navigate = useNavigate();
  const {
    user,
    isModerator,
    loading,
    authError,
    demoModeratorActive,
    setDemoModeratorActive,
    signIn,
    signOut,
  } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  if (!loading && (isModerator || (!isSupabaseConfigured && demoModeratorActive))) {
    return <Navigate to="/moderator" replace />;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!email.trim() || !password) {
      setFormError('Please enter your email and password.');
      return;
    }

    setSubmitting(true);
    try {
      await signIn(email, password);
      navigate('/moderator');
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Unable to sign in. Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (!loading && user && !isModerator) {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-rose-200 bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-start gap-3">
          <AlertCircle className="mt-0.5 h-6 w-6 shrink-0 text-rose-600" aria-hidden="true" />
          <div>
            <h1 className="text-lg font-bold text-slate-900">Access denied</h1>
            <p className="mt-1 text-sm text-slate-600">
              Signed in as <span className="font-medium text-slate-900">{user.email}</span>,
              but this account is not authorized as a NammaFix moderator.
            </p>
            <p className="mt-2 text-xs text-slate-500">
              Moderator access must be granted by the project owner in the database{' '}
              <code>public.moderators</code> table.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-3 pt-2">
          <button
            type="button"
            onClick={() => signOut()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Sign out
          </button>
          <Link
            to="/issues"
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Return to issues
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-800">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Moderator Sign In</h1>
            <p className="text-xs text-slate-500">
              Authorized community moderators only
            </p>
          </div>
        </div>

        <p className="mt-4 text-sm text-slate-600">
          Ordinary residents do not need an account to browse, report, or confirm
          issues. Sign in here only if your account has been authorized in{' '}
          <code className="rounded bg-slate-100 px-1 py-0.5 text-xs">
            public.moderators
          </code>
          .
        </p>

        {(formError || authError) && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-900"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{formError || authError}</span>
          </div>
        )}

        {isSupabaseConfigured ? (
          <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="mod-email"
                className="mb-1 block text-sm font-medium text-slate-800"
              >
                Email address
              </label>
              <input
                id="mod-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                placeholder="moderator@example.org"
              />
            </div>

            <div>
              <label
                htmlFor="mod-password"
                className="mb-1 block text-sm font-medium text-slate-800"
              >
                Password
              </label>
              <input
                id="mod-password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
              />
            </div>

            <button
              type="submit"
              disabled={submitting || loading}
              className="flex w-full min-h-[42px] items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
            >
              <Lock className="h-4 w-4" aria-hidden="true" />
              {submitting ? 'Signing in...' : 'Sign in to Moderator Dashboard'}
            </button>
          </form>
        ) : (
          <div className="mt-5 space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950">
            <p className="font-semibold">Local demo mode (Supabase not configured)</p>
            <p>
              Supabase Auth is not connected in this environment. You can preview the
              moderator workflow against local in-memory sample data only.
            </p>
            <button
              type="button"
              onClick={() => {
                setDemoModeratorActive(true);
                navigate('/moderator');
              }}
              className="w-full rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Enter Local Demo Moderator Preview
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
