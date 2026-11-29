import type { Issue } from '../types/issue';

/**
 * Computes a transparent community triage priority score for sorting.
 *
 * Formula:
 *   score = (confirmation_count * 3) + (severity * 4) + min(floor(ageDays / 2), 5)
 *
 * Note: This is a community triage aid only, not an official municipal priority.
 */
export function computePriorityScore(issue: Issue, nowMs: number = Date.now()): number {
  const createdMs = new Date(issue.created_at).getTime();
  const ageDays = Number.isFinite(createdMs)
    ? Math.max(0, (nowMs - createdMs) / (1000 * 60 * 60 * 24))
    : 0;
  const ageBoost = Math.min(Math.floor(ageDays / 2), 5);
  const resolvedPenalty = issue.status === 'resolved' ? -100 : 0;

  return issue.confirmation_count * 3 + issue.severity * 4 + ageBoost + resolvedPenalty;
}
