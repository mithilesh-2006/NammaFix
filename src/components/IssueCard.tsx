import { CheckCircle2, Clock, MapPin, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatRelativeTime } from '../lib/formatters';
import type { Issue } from '../types/issue';
import { CategoryBadge } from './CategoryBadge';
import { StatusBadge } from './StatusBadge';

interface IssueCardProps {
  issue: Issue;
  onConfirm?: (issueId: string) => void;
  isConfirming?: boolean;
}

export function IssueCard({ issue, onConfirm, isConfirming = false }: IssueCardProps) {
  const locationText =
    issue.location_label ||
    `${issue.latitude.toFixed(4)}, ${issue.longitude.toFixed(4)}`;

  return (
    <article className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition-colors hover:border-slate-300">
      <div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <CategoryBadge category={issue.category} />
            {issue.is_sample && (
              <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                Sample data
              </span>
            )}
          </div>
          <StatusBadge status={issue.status} />
        </div>

        <h3 className="text-base font-semibold text-slate-900">
          <Link
            to={`/issues/${issue.id}`}
            className="hover:text-teal-800 hover:underline"
          >
            {issue.title}
          </Link>
        </h3>

        <p className="mt-1.5 line-clamp-2 text-sm text-slate-600">
          {issue.description}
        </p>

        <dl className="mt-4 space-y-1.5 text-xs text-slate-600">
          <div className="flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
            <dt className="sr-only">Approximate location</dt>
            <dd className="truncate">{locationText}</dd>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <div className="flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5 shrink-0 text-teal-700" aria-hidden="true" />
              <dt className="sr-only">Community confirmations</dt>
              <dd className="font-medium text-slate-800">
                {issue.confirmation_count}{' '}
                {issue.confirmation_count === 1
                  ? 'community confirmation'
                  : 'community confirmations'}
              </dd>
            </div>
            <div className="flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
              <dt className="sr-only">Reported time</dt>
              <dd>Reported {formatRelativeTime(issue.created_at)}</dd>
            </div>
          </div>
        </dl>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
        <Link
          to={`/issues/${issue.id}`}
          className="inline-flex min-h-[38px] items-center justify-center rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          View details
        </Link>

        {onConfirm && (
          <button
            type="button"
            disabled={issue.viewer_has_confirmed || isConfirming}
            onClick={() => onConfirm(issue.id)}
            className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors ${
              issue.viewer_has_confirmed
                ? 'cursor-default border border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'bg-teal-700 text-white hover:bg-teal-800 disabled:opacity-60'
            }`}
          >
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            <span>
              {issue.viewer_has_confirmed
                ? 'Confirmed by you'
                : isConfirming
                  ? 'Confirming...'
                  : 'I can confirm this'}
            </span>
          </button>
        )}
      </div>
    </article>
  );
}
