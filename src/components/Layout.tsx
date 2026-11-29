import { FlaskConical, MapPin, Menu, PlusCircle, ShieldCheck, X } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useFlagsmithExperiment } from '../context/FlagsmithContext';
import { isSupabaseConfigured } from '../lib/supabase';

export function Layout({ children }: { children: ReactNode }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { isConfigured: isFlagsmithLive, activeVariant, previewOverride } =
    useFlagsmithExperiment();

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-teal-50 text-teal-900'
        : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
    }`;

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-teal-800 focus:px-4 focus:py-2 focus:text-white"
      >
        Skip to main content
      </a>

      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-700 text-white">
              <MapPin className="h-5 w-5" aria-hidden="true" />
            </span>
            <span>
              <span className="block text-base font-bold tracking-tight text-slate-900">
                NammaFix
              </span>
              <span className="block text-[11px] text-slate-500">
                Community Civic Tracker
              </span>
            </span>
          </Link>

          <nav className="hidden items-center gap-1 md:flex" aria-label="Primary">
            <NavLink to="/" end className={navLinkClass}>
              Home
            </NavLink>
            <NavLink to="/issues" className={navLinkClass}>
              Explore Issues
            </NavLink>
            <NavLink to="/experiment" className={navLinkClass}>
              <span className="inline-flex items-center gap-1.5">
                <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
                Experiment
              </span>
            </NavLink>
            <NavLink to="/moderator" className={navLinkClass}>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Moderator
              </span>
            </NavLink>
            <Link
              to="/report"
              className="ml-2 inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800"
            >
              <PlusCircle className="h-4 w-4" aria-hidden="true" />
              Report an Issue
            </Link>
          </nav>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 md:hidden"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="border-t border-slate-200 bg-white px-4 py-3 md:hidden"
          >
            <div className="flex flex-col gap-1">
              <NavLink
                to="/"
                end
                className={navLinkClass}
                onClick={() => setMobileMenuOpen(false)}
              >
                Home
              </NavLink>
              <NavLink
                to="/issues"
                className={navLinkClass}
                onClick={() => setMobileMenuOpen(false)}
              >
                Explore Issues
              </NavLink>
              <NavLink
                to="/experiment"
                className={navLinkClass}
                onClick={() => setMobileMenuOpen(false)}
              >
                Experiment & Flagsmith
              </NavLink>
              <NavLink
                to="/moderator"
                className={navLinkClass}
                onClick={() => setMobileMenuOpen(false)}
              >
                Moderator Portal
              </NavLink>
              <Link
                to="/report"
                onClick={() => setMobileMenuOpen(false)}
                className="mt-2 inline-flex items-center justify-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white"
              >
                <PlusCircle className="h-4 w-4" aria-hidden="true" />
                Report an Issue
              </Link>
            </div>
          </nav>
        )}

        {(!isSupabaseConfigured || !isFlagsmithLive || previewOverride) && (
          <div className="border-t border-amber-200 bg-amber-50 px-4 py-1.5 text-xs text-amber-950">
            <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
              <span>
                {!isSupabaseConfigured && (
                  <>
                    <strong>Local sample mode:</strong> Supabase env vars are not set yet; showing
                    labelled sample data.{' '}
                  </>
                )}
                {!isFlagsmithLive && (
                  <>
                    <strong>Flagsmith unconfigured:</strong> Using default{' '}
                    <code>{activeVariant}</code> flow.{' '}
                  </>
                )}
                {previewOverride && (
                  <>
                    <strong>Demo preview override active:</strong>{' '}
                    <code>{previewOverride}</code>.
                  </>
                )}
              </span>
              <Link to="/experiment" className="font-medium underline">
                Configure / inspect
              </Link>
            </div>
          </div>
        )}
      </header>

      <main id="main-content" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        {children}
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 text-xs text-slate-600 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>
            <strong>NammaFix</strong> — Community-reported civic issue tracker. Reports and
            confirmations are community signals, not official municipal records.
          </p>
          <p className="flex flex-wrap items-center gap-3 text-slate-500">
            <span>
              Active reporting flow:{' '}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 text-slate-700">
                {activeVariant}
              </code>
            </span>
            <Link to="/moderator" className="font-medium text-slate-700 hover:underline">
              Moderator portal
            </Link>
          </p>
        </div>
      </footer>
    </div>
  );
}
