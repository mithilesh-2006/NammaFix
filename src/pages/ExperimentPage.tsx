import { CheckCircle2, FlaskConical, Info } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useFlagsmithExperiment } from '../context/FlagsmithContext';
import { formatDateTime } from '../lib/formatters';

export function ExperimentPage() {
  const {
    isConfigured,
    isReady,
    flagKey,
    visitorId,
    assignedVariant,
    activeVariant,
    previewOverride,
    setPreviewOverride,
    recentEvents,
  } = useFlagsmithExperiment();

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-slate-900">
          <FlaskConical className="h-6 w-6 text-teal-700" aria-hidden="true" />
          Flagsmith Experimentation & Controls
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Inspect how Flagsmith controls the NammaFix reporting flow and verify live
          non-PII experiment events.
        </p>
      </div>

      {/* Hypothesis */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-3">
        <h2 className="text-base font-semibold text-slate-900">Experiment hypothesis</h2>
        <p className="text-sm text-slate-700">
          Showing nearby existing community issues before submitting a new report will
          increase useful community contributions (new reports + confirmations) and
          reduce duplicate reports per eligible visitor.
        </p>

        <div className="grid gap-4 pt-2 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Variant A — Standard
            </p>
            <p className="mt-1 text-sm font-semibold text-slate-900">
              Direct reporting form
            </p>
            <p className="mt-1 text-xs text-slate-600">
              Opens the report form directly with non-blocking duplicate suggestions
              while filling out location.
            </p>
          </div>

          <div className="rounded-xl border border-teal-200 bg-teal-50/70 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-teal-800">
              Variant B — Community-first
            </p>
            <p className="mt-1 text-sm font-semibold text-slate-900">
              Nearby discovery before new report
            </p>
            <p className="mt-1 text-xs text-slate-700">
              Surfaces nearby reports within 500 m first so residents can confirm or open
              an existing issue before creating a new one.
            </p>
          </div>
        </div>
      </section>

      {/* Live Flagsmith status & demo preview switcher */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
        <h2 className="text-base font-semibold text-slate-900">
          Current environment & variant assignment
        </h2>

        <dl className="grid gap-3 text-xs sm:grid-cols-2">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <dt className="text-slate-500">Flagsmith SDK status</dt>
            <dd className="mt-1 font-semibold text-slate-900">
              {isConfigured
                ? isReady
                  ? 'Connected (Environment ID configured)'
                  : 'Initializing...'
                : 'Not configured (VITE_FLAGSMITH_ENVIRONMENT_ID missing)'}
            </dd>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <dt className="text-slate-500">Feature flag key</dt>
            <dd className="mt-1 font-mono font-semibold text-slate-900">{flagKey}</dd>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <dt className="text-slate-500">Anonymous visitor identity</dt>
            <dd className="mt-1 truncate font-mono text-slate-800">{visitorId}</dd>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <dt className="text-slate-500">Active reporting variant</dt>
            <dd className="mt-1 font-semibold text-teal-800">
              {activeVariant}
              {previewOverride ? ' (Demo preview override)' : ' (Assigned)'}
            </dd>
          </div>
        </dl>

        <div className="border-t border-slate-100 pt-4 space-y-2">
          <p className="text-xs font-semibold text-slate-800">
            Hackathon demo preview override (local UI only — does not alter Flagsmith
            rollout):
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setPreviewOverride(null)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${
                previewOverride === null
                  ? 'border-teal-700 bg-teal-50 text-teal-900'
                  : 'border-slate-300 bg-white text-slate-700'
              }`}
            >
              Use Flagsmith assignment ({assignedVariant})
            </button>
            <button
              type="button"
              onClick={() => setPreviewOverride('standard')}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${
                previewOverride === 'standard'
                  ? 'border-teal-700 bg-teal-50 text-teal-900'
                  : 'border-slate-300 bg-white text-slate-700'
              }`}
            >
              Preview Variant A (standard)
            </button>
            <button
              type="button"
              onClick={() => setPreviewOverride('community_first')}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${
                previewOverride === 'community_first'
                  ? 'border-teal-700 bg-teal-50 text-teal-900'
                  : 'border-slate-300 bg-white text-slate-700'
              }`}
            >
              Preview Variant B (community_first)
            </button>
          </div>
          <div className="pt-2">
            <Link
              to="/report"
              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800"
            >
              Test active reporting flow
            </Link>
          </div>
        </div>
      </section>

      {/* Event log */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">
            Session event telemetry log
          </h2>
          <span className="text-xs text-slate-500">
            Emitted only on actual user actions
          </span>
        </div>

        <div className="flex items-start gap-2 rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
          <span>
            No personal data (names, emails, phone numbers, descriptions, or exact
            addresses) is sent in Flagsmith event payloads.
          </span>
        </div>

        {recentEvents.length === 0 ? (
          <p className="text-sm text-slate-500">
            No events emitted yet in this session. Confirm an issue or open the reporting
            flow to observe real events.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100 text-xs">
            {recentEvents.map((ev) => (
              <li key={ev.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
                    <code className="font-semibold text-slate-900">{ev.event}</code>
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-700">
                      {ev.sentToFlagsmith ? 'Sent to Flagsmith' : 'Local log only'}
                    </span>
                  </div>
                  <p className="font-mono text-[11px] text-slate-600">
                    {JSON.stringify(ev.metadata)}
                  </p>
                </div>
                <span className="text-slate-500">{formatDateTime(ev.timestamp)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
