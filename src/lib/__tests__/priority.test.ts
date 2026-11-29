import { describe, expect, it } from 'vitest';
import { computePriorityScore } from '../priority';
import type { Issue } from '../../types/issue';

function baseIssue(overrides: Partial<Issue>): Issue {
  return {
    id: '1',
    title: 'Sample',
    description: 'Sample description text',
    category: 'pothole',
    latitude: 12.97,
    longitude: 77.64,
    location_label: null,
    status: 'reported',
    severity: 2,
    created_by: null,
    created_at: new Date('2026-11-25T10:00:00Z').toISOString(),
    updated_at: new Date('2026-11-25T10:00:00Z').toISOString(),
    resolved_at: null,
    resolution_note: null,
    confirmation_count: 1,
    ...overrides,
  };
}

describe('computePriorityScore', () => {
  const nowMs = new Date('2026-11-27T10:00:00Z').getTime();

  it('gives higher score to issues with more confirmations and higher severity', () => {
    const low = baseIssue({ confirmation_count: 1, severity: 1 });
    const high = baseIssue({ confirmation_count: 5, severity: 3 });
    expect(computePriorityScore(high, nowMs)).toBeGreaterThan(
      computePriorityScore(low, nowMs),
    );
  });

  it('places resolved issues below active issues', () => {
    const active = baseIssue({ status: 'reported', confirmation_count: 0, severity: 1 });
    const resolved = baseIssue({ status: 'resolved', confirmation_count: 5, severity: 3 });
    expect(computePriorityScore(active, nowMs)).toBeGreaterThan(
      computePriorityScore(resolved, nowMs),
    );
  });
});
