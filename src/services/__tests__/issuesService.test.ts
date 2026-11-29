import { beforeEach, describe, expect, it, vi } from 'vitest';

// Ensure local demo mode (unconfigured Supabase) is exercised deterministically
vi.mock('../../lib/supabase', () => ({
  isSupabaseConfigured: false,
  supabase: null,
}));

import {
  confirmIssue,
  createIssue,
  fetchIssueById,
  fetchIssues,
  reopenIssue,
} from '../issuesService';

describe('issuesService (local demo store)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('creates an issue, retrieves it by id, and prevents duplicate confirmations', async () => {
    const created = await createIssue({
      title: 'Broken footpath slab near metro exit',
      description: 'Concrete slab over drain is cracked and tilted near the south gate.',
      category: 'other',
      latitude: 12.975,
      longitude: 77.64,
      location_label: 'Indiranagar Metro South Exit',
      severity: 2,
    });

    expect(created.id).toBeTruthy();
    expect(created.status).toBe('reported');
    expect(created.confirmation_count).toBe(0);

    const fetched = await fetchIssueById(created.id);
    expect(fetched?.title).toBe('Broken footpath slab near metro exit');

    const firstConfirm = await confirmIssue(created.id);
    expect(firstConfirm.alreadyConfirmed).toBe(false);

    const secondConfirm = await confirmIssue(created.id);
    expect(secondConfirm.alreadyConfirmed).toBe(true);

    const afterConfirm = await fetchIssueById(created.id);
    expect(afterConfirm?.confirmation_count).toBe(1);
    expect(afterConfirm?.viewer_has_confirmed).toBe(true);
  });

  it('rejects reopening a non-resolved issue and allows reopening a resolved sample issue', async () => {
    const all = await fetchIssues();
    const reported = all.find((i) => i.status === 'reported');
    const resolved = all.find((i) => i.status === 'resolved');

    expect(reported).toBeDefined();
    expect(resolved).toBeDefined();

    await expect(reopenIssue(reported!.id, 'Still broken')).rejects.toThrow(
      /Only resolved issues/i,
    );

    const reopened = await reopenIssue(resolved!.id, 'Water seepage returned');
    expect(reopened.status).toBe('reopened');
    expect(reopened.resolved_at).toBeNull();
    expect(reopened.updates?.[0]?.new_status).toBe('reopened');
    expect(reopened.updates?.[0]?.note).toBe('Water seepage returned');
  });
});
