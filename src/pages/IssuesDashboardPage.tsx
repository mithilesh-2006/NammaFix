import { AlertCircle, List, Map as MapIcon, PlusCircle, RefreshCw, Search } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { IssueCard } from '../components/IssueCard';
import { IssueMap } from '../components/IssueMap';
import { useFlagsmithExperiment } from '../context/FlagsmithContext';
import { ISSUE_CATEGORIES, ISSUE_STATUSES } from '../lib/constants';
import { computePriorityScore } from '../lib/priority';
import { confirmIssue, fetchIssues } from '../services/issuesService';
import type { Issue, IssueCategory, IssueStatus } from '../types/issue';

type SortOption = 'newest' | 'priority';
type ViewMode = 'split' | 'list' | 'map';

export function IssuesDashboardPage() {
  const navigate = useNavigate();
  const { trackEvent } = useFlagsmithExperiment();

  const [issues, setIssues] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<IssueCategory | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<IssueStatus | 'all'>('all');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [viewMode, setViewMode] = useState<ViewMode>('split');

  const loadIssues = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchIssues();
      setIssues(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load community issues.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadIssues();
  }, [loadIssues]);

  const filteredIssues = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const filtered = issues.filter((issue) => {
      if (categoryFilter !== 'all' && issue.category !== categoryFilter) {
        return false;
      }
      if (statusFilter !== 'all' && issue.status !== statusFilter) {
        return false;
      }
      if (q) {
        const haystack = `${issue.title} ${issue.description} ${issue.location_label ?? ''}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'priority') {
        const diff = computePriorityScore(b) - computePriorityScore(a);
        if (diff !== 0) return diff;
      }
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });
  }, [issues, searchQuery, categoryFilter, statusFilter, sortBy]);

  const handleConfirm = async (issueId: string) => {
    setConfirmingId(issueId);
    setFeedback(null);
    try {
      const result = await confirmIssue(issueId);
      if (result.alreadyConfirmed) {
        setFeedback('You have already confirmed this issue.');
      } else {
        trackEvent('issue_confirmed', { issue_id: issueId, source: 'dashboard' });
        setFeedback(
          'Your confirmation has been added. This helps the community understand whether the issue is still present.',
        );
      }
      await loadIssues();
    } catch (err) {
      setFeedback(
        err instanceof Error ? err.message : 'Could not add confirmation. Please try again.',
      );
    } finally {
      setConfirmingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Community Issue Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Browse neighborhood reports, confirm issues you can verify in person, and
            follow status updates.
          </p>
        </div>

        <Link
          to="/report"
          className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800"
        >
          <PlusCircle className="h-4 w-4" aria-hidden="true" />
          Report an Issue
        </Link>
      </div>

      {/* Filters & controls */}
      <section
        aria-label="Filter and sort issues"
        className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs"
      >
        <div className="grid gap-3 md:grid-cols-4">
          <div className="md:col-span-2">
            <label htmlFor="issue-search" className="mb-1 block text-xs font-medium text-slate-700">
              Search by keyword or area
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="issue-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="e.g., pothole, Indiranagar, streetlight..."
                className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400"
              />
            </div>
          </div>

          <div>
            <label htmlFor="category-filter" className="mb-1 block text-xs font-medium text-slate-700">
              Category
            </label>
            <select
              id="category-filter"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as IssueCategory | 'all')}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            >
              <option value="all">All categories</option>
              {ISSUE_CATEGORIES.map((cat) => (
                <option key={cat.value} value={cat.value}>
                  {cat.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="status-filter" className="mb-1 block text-xs font-medium text-slate-700">
              Status
            </label>
            <select
              id="status-filter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as IssueStatus | 'all')}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            >
              <option value="all">All statuses</option>
              {ISSUE_STATUSES.map((st) => (
                <option key={st.value} value={st.value}>
                  {st.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
          <div className="flex items-center gap-2">
            <label htmlFor="sort-by" className="text-xs font-medium text-slate-700">
              Sort by:
            </label>
            <select
              id="sort-by"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800"
            >
              <option value="newest">Newest first</option>
              <option value="priority">Community triage priority</option>
            </select>
            {sortBy === 'priority' && (
              <span className="hidden text-xs text-slate-500 sm:inline">
                (Combines confirmations, impact level, and age; not an official ranking)
              </span>
            )}
          </div>

          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5" role="group" aria-label="Display mode">
            <button
              type="button"
              onClick={() => setViewMode('split')}
              className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                viewMode === 'split'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Map & List
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium ${
                viewMode === 'list'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <List className="h-3.5 w-3.5" aria-hidden="true" />
              List only
            </button>
            <button
              type="button"
              onClick={() => setViewMode('map')}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium ${
                viewMode === 'map'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <MapIcon className="h-3.5 w-3.5" aria-hidden="true" />
              Map only
            </button>
          </div>
        </div>
      </section>

      {feedback && (
        <div
          role="status"
          className="rounded-lg border border-teal-200 bg-teal-50 px-4 py-3 text-sm text-teal-950"
        >
          {feedback}
        </div>
      )}

      {loading && (
        <div className="grid gap-4 md:grid-cols-2" aria-busy="true" aria-label="Loading issues">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-48 animate-pulse rounded-xl border border-slate-200 bg-white p-5"
            />
          ))}
        </div>
      )}

      {!loading && error && (
        <div
          role="alert"
          className="flex flex-col items-start justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 p-5 sm:flex-row sm:items-center"
        >
          <div className="flex items-start gap-2.5 text-sm text-rose-900">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-semibold">Could not load community issues</p>
              <p className="mt-0.5 text-rose-800">{error}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={loadIssues}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-white px-3.5 py-2 text-xs font-semibold text-rose-900 hover:bg-rose-100"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Retry
          </button>
        </div>
      )}

      {!loading && !error && filteredIssues.length === 0 && (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
          <p className="text-sm font-medium text-slate-900">
            No issues found in this area yet. You can report a problem or try a wider
            search.
          </p>
          <div className="mt-4 flex justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setCategoryFilter('all');
                setStatusFilter('all');
              }}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Clear filters
            </button>
            <Link
              to="/report"
              className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800"
            >
              Report an Issue
            </Link>
          </div>
        </div>
      )}

      {!loading && !error && filteredIssues.length > 0 && (
        <div className="space-y-6">
          {(viewMode === 'split' || viewMode === 'map') && (
            <div className="space-y-2">
              <IssueMap
                issues={filteredIssues}
                onSelectIssue={(id) => navigate(`/issues/${id}`)}
                heightClassName={viewMode === 'map' ? 'h-[480px]' : 'h-80'}
                ariaLabel="Map of filtered community issues"
              />
              <p className="text-xs text-slate-500">
                Showing {filteredIssues.length}{' '}
                {filteredIssues.length === 1 ? 'issue' : 'issues'}. Map locations are
                approximate and represent community reports, not an exhaustive city
                audit.
              </p>
            </div>
          )}

          {(viewMode === 'split' || viewMode === 'list') && (
            <div className="grid gap-4 md:grid-cols-2">
              {filteredIssues.map((issue) => (
                <IssueCard
                  key={issue.id}
                  issue={issue}
                  onConfirm={handleConfirm}
                  isConfirming={confirmingId === issue.id}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
