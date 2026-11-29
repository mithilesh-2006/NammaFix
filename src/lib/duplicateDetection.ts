import type { DuplicateCandidate, Issue, IssueCategory } from '../types/issue';
import { formatDistance, haversineDistanceMeters } from './geo';

/**
 * Default geographic radius (in meters) used to search for potential
 * duplicate civic issues around a proposed report location.
 */
export const DUPLICATE_RADIUS_METERS = 500;

const STOPWORDS = new Set([
  'the',
  'and',
  'for',
  'with',
  'that',
  'this',
  'from',
  'near',
  'here',
  'there',
  'have',
  'has',
  'are',
  'was',
  'been',
  'very',
  'road',
  'street',
  'area',
  'issue',
  'problem',
]);

export function tokenize(text: string): Set<string> {
  const words = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((word) => word.length >= 3 && !STOPWORDS.has(word));
  return new Set(words);
}

export function jaccardSimilarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let intersection = 0;
  for (const token of a) {
    if (b.has(token)) intersection += 1;
  }
  const union = a.size + b.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

export interface DuplicateQuery {
  latitude: number;
  longitude: number;
  category?: IssueCategory;
  title?: string;
  description?: string;
  radiusMeters?: number;
  limit?: number;
}

/**
 * Finds and ranks potentially similar existing issues within a configurable
 * geographic radius.
 *
 * Scoring model (explainable, 0.0 to 1.0):
 * - Category match: +0.45
 * - Proximity within radius: up to +0.35 (linear decay from 0 m to radiusMeters)
 * - Keyword overlap (Jaccard on title + description): up to +0.20
 *
 * An issue is included as a candidate if it is within `radiusMeters` AND
 * either matches the selected category OR has a combined score >= 0.30
 * (or if no category/text is provided yet, any nearby issue within radius).
 */
export function findDuplicateCandidates(
  issues: Issue[],
  query: DuplicateQuery,
): DuplicateCandidate[] {
  const radiusMeters = query.radiusMeters ?? DUPLICATE_RADIUS_METERS;
  const limit = query.limit ?? 5;
  const queryTokens = tokenize(`${query.title ?? ''} ${query.description ?? ''}`);
  const hasText = queryTokens.size > 0;

  const candidates: DuplicateCandidate[] = [];

  for (const issue of issues) {
    const distanceMeters = haversineDistanceMeters(
      query.latitude,
      query.longitude,
      issue.latitude,
      issue.longitude,
    );

    if (distanceMeters > radiusMeters) {
      continue;
    }

    const categoryMatch = query.category ? issue.category === query.category : false;
    const issueTokens = tokenize(`${issue.title} ${issue.description}`);
    const textSimilarity = hasText ? jaccardSimilarity(queryTokens, issueTokens) : 0;
    const proximityScore = Math.max(0, 1 - distanceMeters / radiusMeters);

    const score =
      (categoryMatch ? 0.45 : 0) +
      proximityScore * 0.35 +
      textSimilarity * 0.2;

    const shouldInclude =
      !query.category && !hasText
        ? true
        : categoryMatch || score >= 0.30 || textSimilarity >= 0.2;

    if (!shouldInclude) {
      continue;
    }

    const reasons: string[] = [];
    if (categoryMatch) reasons.push('Same category');
    reasons.push(`${formatDistance(distanceMeters)} away`);
    if (textSimilarity >= 0.15) reasons.push('Similar keywords');

    candidates.push({
      issue,
      distanceMeters,
      textSimilarity,
      categoryMatch,
      score: Number(score.toFixed(3)),
      reason: reasons.join(' · '),
    });
  }

  return candidates
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return a.distanceMeters - b.distanceMeters;
    })
    .slice(0, limit);
}
