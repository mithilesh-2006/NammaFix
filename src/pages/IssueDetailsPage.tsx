import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Info,
  MapPin,
  RotateCcw,
  Users,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CategoryBadge } from '../components/CategoryBadge';
import { IssueMap } from '../components/IssueMap';
import { StatusBadge } from '../components/StatusBadge';
import { useFlagsmithExperiment } from '../context/FlagsmithContext';
import { STATUS_MAP } from '../lib/constants';
import { DUPLICATE_RADIUS_METERS, findDuplicateCandidates } from '../lib/duplicateDetection';
import { formatDateTime, formatRelativeTime } from '../lib/formatters';
import { formatDistance } from '../lib/geo';
import {
  confirmIssue,
  fetchIssueById,
  fetchIssues,
  reopenIssue,
} from '../services/issuesService';
import type { Issue } from '../types/issue';

export function IssueDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const { trackEvent } = useFlagsmithExperiment();

  const [issue, setIssue] = useState<Issue | null>(null);
  const [allIssues, setAllIssues] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [reopening, setReopening] = useState(false);
  const [reopenNote, setReopenNote] = useState('');
  const [showReopenBox, setShowReopenBox] = useState(false);

  const loadDetails = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const [detail, list] = await Promise.all([fetchIssueById(id), fetchIssues()]);
      setIssue(detail);
      setAllIssues(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load issue details.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetails();
  }, [loadDetails]);

  const similarIssues = useMemo(() => {
    if (!issue) return [];
    const others = allIssues.filter((item) => item.id !== issue.id);
    return findDuplicateCandidates(others, {
      latitude: issue.latitude,
      longitude: issue.longitude,
      category: issue.category,
      title: issue.title,
      description: issue.description,
      radiusMeters: DUPLICATE_RADIUS_METERS,
      limit: 3,
    });
  }, [issue, allIssues]);

  const handleConfirm = async () => {
    if (!issue) return;
    setConfirming(true);
    setFeedback(null);
    try {
      const res = await confirmIssue(issue.id);
      if (res.alreadyConfirmed) {
        setFeedback('You have already confirmed this issue.');
      } else {
        trackEvent('issue_confirmed', { issue_id: issue.id, source: 'issue_details' });
        setFeedback(
          'Your confirmation has been added. This helps the community understand whether the issue is still present.',
        );
      }
      await loadDetails();
    } catch (err) {
      setFeedback(
        err instanceof Error ? err.message : 'Could not save confirmation.',
      );
    } finally {
      setConfirming(false);
    }
  };

  const handleReopen = async () => {
    if (!issue) return;
    setReopening(true);
    setFeedback(null);
    try {
      await reopenIssue(issue.id, reopenNote);
      setShowReopenBox(false);
      setReopenNote('');
      setFeedback('Issue marked as Reopened based on your resident update.');
      await loadDetails();
    } catch (err) {
      setFeedback(
        err instanceof Error ? err.message : 'Could not reopen this issue.',
      );
    } finally {
      setReopening(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4" aria-busy="true">
        <div className="h-8 w-48 animate-pulse rounded bg-slate-200" />
        <div className="h-64 animate-pulse rounded-2xl bg-white border border-slate-200" />
      </div>
    );
  }

  if (error || !issue) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-900">
        <div className="flex items-start gap-2.5">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-semibold">Issue unavailable</p>
            <p className="mt-1">{error || 'This issue could not be found.'}</p>
            <Link
              to="/issues"
              className="mt-3 inline-flex items-center gap-1.5 font-semibold underline"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to issues
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const locationText =
    issue.location_label ||
    `${issue.latitude.toFixed(4)}, ${issue.longitude.toFixed(4)}`;

  return (
    <div className="space-y-6">
      <Link
        to="/issues"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to community issues
      </Link>

      {feedback && (
        <div
          role="status"
          className="rounded-lg border border-teal-200 bg-teal-50 px-4 py-3 text-sm text-teal-950"
        >
          {feedback}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main details */}
        <div className="space-y-6 lg:col-span-2">
          <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex flex-wrap items-center gap-2">
              <CategoryBadge category={issue.category} />
              <StatusBadge status={issue.status} />
              {issue.is_sample && (
                <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-600">
                  Sample data
                </span>
              )}
            </div>

            <h1 className="mt-3 text-2xl font-bold text-slate-900">{issue.title}</h1>

            <p className="mt-2 text-xs text-slate-600">
              {STATUS_MAP[issue.status].description}
            </p>

            <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-slate-700">
              {issue.description}
            </p>

            {issue.media && issue.media.length > 0 && (
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                {issue.media.map(
                  (item) =>
                    item.public_url && (
                      <img
                        key={item.id}
                        src={item.public_url}
                        alt={`Resident-uploaded photo for ${issue.title}`}
                        className="max-h-72 w-full rounded-xl border border-slate-200 object-cover"
                      />
                    ),
                )}
              </div>
            )}

            <dl className="mt-6 grid gap-3 border-t border-slate-100 pt-4 text-xs text-slate-600 sm:grid-cols-3">
              <div className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                <div>
                  <dt className="font-medium text-slate-800">Approximate location</dt>
                  <dd>{locationText}</dd>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                <div>
                  <dt className="font-medium text-slate-800">Reported</dt>
                  <dd>{formatRelativeTime(issue.created_at)}</dd>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Users className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" aria-hidden="true" />
                <div>
                  <dt className="font-medium text-slate-800">Confirmations</dt>
                  <dd>{issue.confirmation_count} resident confirmations</dd>
                </div>
              </div>
            </dl>

            {issue.status === 'resolved' && issue.resolution_note && (
              <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-950">
                <p className="font-semibold">Resolution note</p>
                <p className="mt-1">{issue.resolution_note}</p>
                {issue.resolved_at && (
                  <p className="mt-1 text-xs text-emerald-800">
                    Marked resolved on {formatDateTime(issue.resolved_at)}
                  </p>
                )}
              </div>
            )}
          </article>

          {/* Map */}
          <section className="space-y-2">
            <h2 className="text-base font-semibold text-slate-900">Issue location</h2>
            <IssueMap
              issues={[issue]}
              center={[issue.latitude, issue.longitude]}
              zoom={15}
              heightClassName="h-64"
              ariaLabel={`Map showing approximate location of ${issue.title}`}
            />
          </section>

          {/* Status history */}
          <section
            aria-labelledby="history-heading"
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
          >
            <h2 id="history-heading" className="text-base font-semibold text-slate-900">
              Status update history
            </h2>
            {!issue.updates || issue.updates.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">
                No status updates recorded yet.
              </p>
            ) : (
              <ol className="mt-4 space-y-4 border-l-2 border-slate-200 pl-4">
                {issue.updates.map((upd) => (
                  <li key={upd.id} className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={upd.new_status} />
                      <span className="text-xs text-slate-500">
                        {formatDateTime(upd.created_at)}
                      </span>
                    </div>
                    {upd.note && <p className="text-sm text-slate-700">{upd.note}</p>}
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>

        {/* Sidebar actions */}
        <aside className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
            <h2 className="text-base font-semibold text-slate-900">
              Community confirmation
            </h2>
            <p className="text-xs leading-relaxed text-slate-600">
              If you have seen this issue in person, confirming it helps neighbors
              understand whether the problem is still present without creating a
              duplicate report.
            </p>

            <button
              type="button"
              disabled={issue.viewer_has_confirmed || confirming}
              onClick={handleConfirm}
              className={`flex w-full min-h-[44px] items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors ${
                issue.viewer_has_confirmed
                  ? 'cursor-default border border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'bg-teal-700 text-white hover:bg-teal-800 disabled:opacity-60'
              }`}
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              {issue.viewer_has_confirmed
                ? 'You confirmed this issue'
                : confirming
                  ? 'Saving confirmation...'
                  : 'I can confirm this issue'}
            </button>

            <div className="flex items-start gap-2 rounded-lg bg-slate-50 p-3 text-[11px] text-slate-600">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
              <span>
                A resident confirmation is a community signal—not an official municipal
                verification. Duplicate confirmations are limited per browser session
                when sign-in is not active.
              </span>
            </div>

            {issue.status === 'resolved' && (
              <div className="border-t border-slate-100 pt-4">
                {!showReopenBox ? (
                  <button
                    type="button"
                    onClick={() => setShowReopenBox(true)}
                    className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    Report issue is still present
                  </button>
                ) : (
                  <div className="space-y-2">
                    <label
                      htmlFor="reopen-note"
                      className="block text-xs font-medium text-slate-700"
                    >
                      Briefly explain what is still present:
                    </label>
                    <textarea
                      id="reopen-note"
                      rows={2}
                      value={reopenNote}
                      onChange={(e) => setReopenNote(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 p-2 text-xs"
                      placeholder="e.g., Patch washed out after rain"
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={reopening}
                        onClick={handleReopen}
                        className="rounded-lg bg-rose-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-800 disabled:opacity-60"
                      >
                        {reopening ? 'Reopening...' : 'Reopen issue'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowReopenBox(false)}
                        className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-700"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
            <h2 className="text-base font-semibold text-slate-900">
              Similar nearby issues
            </h2>
            {similarIssues.length === 0 ? (
              <p className="text-xs text-slate-500">
                No other similar issues found within {DUPLICATE_RADIUS_METERS} m.
              </p>
            ) : (
              <ul className="space-y-2.5">
                {similarIssues.map(({ issue: sim, distanceMeters }) => (
                  <li
                    key={sim.id}
                    className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs"
                  >
                    <Link
                      to={`/issues/${sim.id}`}
                      className="font-semibold text-slate-900 hover:text-teal-800 hover:underline"
                    >
                      {sim.title}
                    </Link>
                    <div className="mt-1 flex items-center justify-between text-slate-600">
                      <span>{formatDistance(distanceMeters)} away</span>
                      <span>{sim.confirmation_count} confirmations</span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
