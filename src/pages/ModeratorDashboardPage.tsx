import {
  AlertCircle,
  CheckCircle2,
  Clock,
  LogOut,
  MapPin,
  RefreshCw,
  Search,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { CategoryBadge } from '../components/CategoryBadge';
import { IssueMap } from '../components/IssueMap';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { ISSUE_CATEGORIES, ISSUE_STATUSES } from '../lib/constants';
import { formatDateTime, formatRelativeTime } from '../lib/formatters';
import { computePriorityScore } from '../lib/priority';
import { getAllowedModeratorTransitions } from '../lib/statusTransitions';
import { isSupabaseConfigured } from '../lib/supabase';
import { fetchIssueById, fetchIssues } from '../services/issuesService';
import { transitionIssueStatus } from '../services/moderationService';
import type { Issue, IssueCategory, IssueStatus } from '../types/issue';

export function ModeratorDashboardPage() {
  const {
    user,
    isModerator,
    role,
    loading: authLoading,
    demoModeratorActive,
    signOut,
  } = useAuth();

  const [issues, setIssues] = useState<Issue[]>([]);
  const [loadingIssues, setLoadingIssues] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [selectedIssueId, setSelectedIssueId] = useState<string | null>(null);
  const [selectedDetail, setSelectedDetail] = useState<Issue | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<IssueCategory | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<IssueStatus | 'all'>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'priority'>('priority');

  const [statusNote, setStatusNote] = useState('');
  const [transitioning, setTransitioning] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  const isAuthorized =
    isModerator || (!isSupabaseConfigured && demoModeratorActive);

  const loadAllIssues = useCallback(async () => {
    setLoadingIssues(true);
    setLoadError(null);
    try {
      const data = await fetchIssues();
      setIssues(data);
      setSelectedIssueId((prev) => prev ?? data[0]?.id ?? null);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to load issues.');
    } finally {
      setLoadingIssues(false);
    }
  }, []);

  const loadSelectedDetail = useCallback(async (issueId: string) => {
    setLoadingDetail(true);
    try {
      const detail = await fetchIssueById(issueId);
      setSelectedDetail(detail);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Unable to load issue details.',
      );
    } finally {
      setLoadingDetail(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading && isAuthorized) {
      loadAllIssues();
    }
  }, [authLoading, isAuthorized, loadAllIssues]);

  useEffect(() => {
    if (selectedIssueId && isAuthorized) {
      loadSelectedDetail(selectedIssueId);
      setActionError(null);
      setActionSuccess(null);
      setStatusNote('');
    }
  }, [selectedIssueId, isAuthorized, loadSelectedDetail]);

  const filteredIssues = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = issues.filter((issue) => {
      if (categoryFilter !== 'all' && issue.category !== categoryFilter) return false;
      if (statusFilter !== 'all' && issue.status !== statusFilter) return false;
      if (q) {
        const hay = `${issue.title} ${issue.description} ${issue.location_label ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'priority') {
        const diff = computePriorityScore(b) - computePriorityScore(a);
        if (diff !== 0) return diff;
      }
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });
  }, [issues, searchQuery, categoryFilter, statusFilter, sortBy]);

  if (authLoading) {
    return (
      <div className="space-y-4" aria-busy="true">
        <div className="h-8 w-64 animate-pulse rounded bg-slate-200" />
        <div className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white" />
      </div>
    );
  }

  if (!user && !(!isSupabaseConfigured && demoModeratorActive)) {
    return <Navigate to="/moderator/login" replace />;
  }

  if (user && !isModerator) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-rose-200 bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-start gap-3">
          <AlertCircle className="mt-0.5 h-6 w-6 shrink-0 text-rose-600" aria-hidden="true" />
          <div>
            <h1 className="text-lg font-bold text-slate-900">Access denied</h1>
            <p className="mt-1 text-sm text-slate-600">
              Your account ({user.email}) does not have moderator permissions.
            </p>
          </div>
        </div>
        <div className="flex gap-3">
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
            Explore Issues
          </Link>
        </div>
      </div>
    );
  }

  const handleTransition = async (
    nextStatus: 'acknowledged' | 'in_progress' | 'resolved',
  ) => {
    if (!selectedDetail) return;
    setActionError(null);
    setActionSuccess(null);
    setTransitioning(true);

    try {
      const updated = await transitionIssueStatus(
        selectedDetail.id,
        selectedDetail.status,
        nextStatus,
        statusNote,
      );
      setSelectedDetail(updated);
      setIssues((prev) =>
        prev.map((item) => (item.id === updated.id ? { ...item, ...updated } : item)),
      );
      setStatusNote('');
      setActionSuccess(`Issue status updated to "${nextStatus.replace('_', ' ')}".`);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Could not update issue status.',
      );
    } finally {
      setTransitioning(false);
    }
  };

  const allowedTransitions = selectedDetail
    ? getAllowedModeratorTransitions(selectedDetail.status)
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-6 w-6 text-teal-700" aria-hidden="true" />
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Moderator Triage Dashboard
            </h1>
          </div>
          <p className="mt-1 text-xs text-slate-600">
            {user
              ? `Signed in as ${user.email} (${role ?? 'moderator'})`
              : 'Local demo moderator preview (in-memory sample data only)'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadAllIssues}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => signOut()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            Sign out
          </button>
        </div>
      </div>

      {/* Filters */}
      <section
        aria-label="Filter moderator queue"
        className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:grid-cols-2 lg:grid-cols-4"
      >
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Search issues"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search title, area..."
            className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm"
          />
        </div>

        <select
          aria-label="Filter by category"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as IssueCategory | 'all')}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
        >
          <option value="all">All categories</option>
          {ISSUE_CATEGORIES.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as IssueStatus | 'all')}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
        >
          <option value="all">All statuses</option>
          {ISSUE_STATUSES.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>

        <select
          aria-label="Sort issues"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as 'newest' | 'priority')}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
        >
          <option value="priority">Sort: Triage priority</option>
          <option value="newest">Sort: Newest first</option>
        </select>
      </section>

      {loadError && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900"
        >
          {loadError}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Queue list */}
        <div className="space-y-2 lg:col-span-5">
          <p className="text-xs font-medium text-slate-500">
            {loadingIssues
              ? 'Loading queue...'
              : `${filteredIssues.length} matching ${
                  filteredIssues.length === 1 ? 'issue' : 'issues'
                }`}
          </p>

          {!loadingIssues && filteredIssues.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-600">
              No issues match the current filters.
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[680px] overflow-y-auto pr-1">
              {filteredIssues.map((issue) => {
                const isSelected = issue.id === selectedIssueId;
                return (
                  <button
                    key={issue.id}
                    type="button"
                    onClick={() => setSelectedIssueId(issue.id)}
                    className={`w-full rounded-xl border p-4 text-left transition-colors ${
                      isSelected
                        ? 'border-teal-700 bg-teal-50/40 ring-1 ring-teal-700'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <CategoryBadge category={issue.category} />
                      <StatusBadge status={issue.status} />
                    </div>
                    <p className="mt-2 text-sm font-semibold text-slate-900">
                      {issue.title}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-600">
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
                        {issue.confirmation_count} confirmations
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                        {formatRelativeTime(issue.created_at)}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Selected issue inspector */}
        <div className="lg:col-span-7">
          {loadingDetail ? (
            <div className="h-80 animate-pulse rounded-2xl border border-slate-200 bg-white" />
          ) : !selectedDetail ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              Select an issue from the queue to inspect details and update its status.
            </div>
          ) : (
            <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <CategoryBadge category={selectedDetail.category} />
                  <StatusBadge status={selectedDetail.status} />
                </div>
                <Link
                  to={`/issues/${selectedDetail.id}`}
                  className="text-xs font-semibold text-teal-800 underline"
                >
                  Open public page
                </Link>
              </div>

              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  {selectedDetail.title}
                </h2>
                <p className="mt-2 whitespace-pre-line text-sm text-slate-700">
                  {selectedDetail.description}
                </p>
              </div>

              {selectedDetail.media && selectedDetail.media.length > 0 && (
                <div className="grid gap-3 sm:grid-cols-2">
                  {selectedDetail.media.map(
                    (m) =>
                      m.public_url && (
                        <img
                          key={m.id}
                          src={m.public_url}
                          alt={`Uploaded photo for ${selectedDetail.title}`}
                          className="max-h-56 w-full rounded-xl border border-slate-200 object-cover"
                        />
                      ),
                  )}
                </div>
              )}

              <div className="flex flex-wrap gap-4 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-slate-400" aria-hidden="true" />
                  {selectedDetail.location_label ||
                    `${selectedDetail.latitude.toFixed(4)}, ${selectedDetail.longitude.toFixed(4)}`}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Users className="h-4 w-4 text-teal-700" aria-hidden="true" />
                  {selectedDetail.confirmation_count} resident confirmations
                </span>
              </div>

              <IssueMap
                issues={[selectedDetail]}
                center={[selectedDetail.latitude, selectedDetail.longitude]}
                zoom={15}
                heightClassName="h-52"
                ariaLabel={`Map location for ${selectedDetail.title}`}
              />

              {/* Moderator status transition panel */}
              <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
                <h3 className="text-sm font-semibold text-slate-900">
                  Update issue status
                </h3>

                {actionSuccess && (
                  <div
                    role="status"
                    className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900"
                  >
                    <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{actionSuccess}</span>
                  </div>
                )}

                {actionError && (
                  <div
                    role="alert"
                    className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-900"
                  >
                    <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{actionError}</span>
                  </div>
                )}

                {allowedTransitions.length === 0 ? (
                  <p className="text-xs text-slate-600">
                    This issue is currently <strong>Resolved</strong>. Only residents can
                    reopen a resolved issue if the problem recurs.
                  </p>
                ) : (
                  <div className="space-y-3">
                    <div>
                      <label
                        htmlFor="mod-status-note"
                        className="mb-1 block text-xs font-medium text-slate-700"
                      >
                        Status / resolution note
                        {allowedTransitions.some((t) => t.requiresNote)
                          ? ' (required when resolving)'
                          : ' (optional)'}
                      </label>
                      <textarea
                        id="mod-status-note"
                        rows={2}
                        value={statusNote}
                        onChange={(e) => setStatusNote(e.target.value)}
                        placeholder="Add context for residents (e.g., repair summary or review note)..."
                        className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-xs text-slate-900"
                      />
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {allowedTransitions.map((opt) => (
                        <button
                          key={opt.nextStatus}
                          type="button"
                          disabled={transitioning}
                          onClick={() => handleTransition(opt.nextStatus)}
                          className="rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
                        >
                          {transitioning ? 'Updating...' : opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Status update history */}
              <div className="space-y-2 border-t border-slate-100 pt-4">
                <h3 className="text-sm font-semibold text-slate-900">
                  Status update history
                </h3>
                {!selectedDetail.updates || selectedDetail.updates.length === 0 ? (
                  <p className="text-xs text-slate-500">No updates recorded yet.</p>
                ) : (
                  <ol className="space-y-3 border-l-2 border-slate-200 pl-4">
                    {selectedDetail.updates.map((upd) => (
                      <li key={upd.id} className="space-y-0.5 text-xs">
                        <div className="flex flex-wrap items-center gap-2">
                          <StatusBadge status={upd.new_status} />
                          <span className="text-slate-500">
                            {formatDateTime(upd.created_at)}
                          </span>
                        </div>
                        {upd.note && <p className="text-slate-700">{upd.note}</p>}
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
