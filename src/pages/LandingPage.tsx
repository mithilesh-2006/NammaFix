import {
  ArrowRight,
  CheckCircle2,
  Eye,
  GitMerge,
  MapPin,
  PlusCircle,
  Search,
} from 'lucide-react';
import { Link } from 'react-router-dom';

export function LandingPage() {
  return (
    <div className="space-y-14">
      {/* Hero */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-10">
        <div className="max-w-3xl space-y-5">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-medium text-teal-900">
            <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
            Neighborhood Civic Issue Tracking
          </span>

          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Turn scattered complaints into shared neighborhood issues.
          </h1>

          <p className="text-base leading-relaxed text-slate-600 sm:text-lg">
            NammaFix helps residents report local problems—like potholes, overflowing
            garbage, broken streetlights, and blocked drains—while surfacing nearby
            reports so neighbors can confirm existing issues instead of filing
            duplicates.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              to="/issues"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
              Explore Issues
            </Link>
            <Link
              to="/report"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
            >
              <PlusCircle className="h-4 w-4 text-teal-700" aria-hidden="true" />
              Report an Issue
            </Link>
          </div>
        </div>
      </section>

      {/* How the reporting workflow works */}
      <section aria-labelledby="workflow-heading" className="space-y-6">
        <div>
          <h2 id="workflow-heading" className="text-xl font-bold text-slate-900">
            How NammaFix works
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            A simple three-step workflow designed to reduce duplicate reports and keep
            status updates transparent.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-teal-50 text-sm font-bold text-teal-800">
              1
            </span>
            <h3 className="mt-3 text-base font-semibold text-slate-900">
              Check nearby reports
            </h3>
            <p className="mt-1.5 text-sm text-slate-600">
              Browse the neighborhood feed or pick your location on the map to see if a
              resident has already reported the same issue within 500 meters.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-teal-50 text-sm font-bold text-teal-800">
              2
            </span>
            <h3 className="mt-3 text-base font-semibold text-slate-900">
              Confirm or report
            </h3>
            <p className="mt-1.5 text-sm text-slate-600">
              If the issue is already listed, confirm that it still exists instead of
              creating a duplicate. If it is new, submit a report with location and
              details.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-teal-50 text-sm font-bold text-teal-800">
              3
            </span>
            <h3 className="mt-3 text-base font-semibold text-slate-900">
              Follow status history
            </h3>
            <p className="mt-1.5 text-sm text-slate-600">
              Track whether an issue is Reported, Acknowledged, In progress, Resolved,
              or Reopened—with clear timestamps and honest labels.
            </p>
          </div>
        </div>
      </section>

      {/* Community benefits */}
      <section aria-labelledby="benefits-heading" className="space-y-6">
        <div>
          <h2 id="benefits-heading" className="text-xl font-bold text-slate-900">
            Why community-first reporting matters
          </h2>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <GitMerge className="h-5 w-5 text-teal-700" aria-hidden="true" />
            <h3 className="mt-3 text-base font-semibold text-slate-900">
              Fewer duplicate complaints
            </h3>
            <p className="mt-1.5 text-sm text-slate-600">
              Instead of five separate posts for the same pothole, confirmations gather
              around one shared record with clear location context.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <CheckCircle2 className="h-5 w-5 text-teal-700" aria-hidden="true" />
            <h3 className="mt-3 text-base font-semibold text-slate-900">
              Clearer community signal
            </h3>
            <p className="mt-1.5 text-sm text-slate-600">
              Resident confirmations show that multiple neighbors observe the issue
              today—without misrepresenting community input as official verification.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <Eye className="h-5 w-5 text-teal-700" aria-hidden="true" />
            <h3 className="mt-3 text-base font-semibold text-slate-900">
              Shared neighborhood visibility
            </h3>
            <p className="mt-1.5 text-sm text-slate-600">
              Anyone can inspect the issue map, list view, and update timeline without
              needing to hunt through scattered chat threads.
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between rounded-xl border border-teal-200 bg-teal-50/70 p-5">
          <div>
            <p className="text-sm font-semibold text-teal-950">
              Ready to check your neighborhood?
            </p>
            <p className="text-xs text-teal-900">
              Explore active reports or test the Flagsmith-powered reporting experiment.
            </p>
          </div>
          <Link
            to="/issues"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-900 hover:underline"
          >
            Open dashboard
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </div>
  );
}
