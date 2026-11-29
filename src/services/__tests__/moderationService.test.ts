import { afterEach, describe, expect, it, vi } from 'vitest';

describe('moderationService (Supabase mode)', () => {
  afterEach(() => {
    vi.resetModules();
    vi.restoreAllMocks();
  });

  it('checks moderator role from public.moderators table', async () => {
    const maybeSingle = vi.fn().mockResolvedValue({
      data: { role: 'moderator' },
      error: null,
    });
    const eq = vi.fn().mockReturnValue({ maybeSingle });
    const select = vi.fn().mockReturnValue({ eq });
    const from = vi.fn().mockReturnValue({ select });

    vi.doMock('../../lib/supabase', () => ({
      isSupabaseConfigured: true,
      supabase: { from },
    }));

    const { checkModeratorRole } = await import('../moderationService');
    const role = await checkModeratorRole('user-123');
    expect(role).toBe('moderator');
    expect(from).toHaveBeenCalledWith('moderators');
    expect(eq).toHaveBeenCalledWith('user_id', 'user-123');
  });

  it('returns non-moderator state when authenticated user is not in moderators', async () => {
    const maybeSingle = vi.fn().mockResolvedValue({ data: null, error: null });
    const eq = vi.fn().mockReturnValue({ maybeSingle });
    const select = vi.fn().mockReturnValue({ eq });
    const from = vi.fn().mockReturnValue({ select });
    const signInWithPassword = vi.fn().mockResolvedValue({
      data: { user: { id: 'user-regular', email: 'resident@example.com' } },
      error: null,
    });

    vi.doMock('../../lib/supabase', () => ({
      isSupabaseConfigured: true,
      supabase: {
        auth: { signInWithPassword },
        from,
      },
    }));

    const { signInModerator } = await import('../moderationService');
    const state = await signInModerator('resident@example.com', 'secret123');
    expect(state.user?.id).toBe('user-regular');
    expect(state.isModerator).toBe(false);
    expect(state.role).toBeNull();
  });

  it('rejects invalid transitions before calling RPC and surfaces unauthorized RPC errors', async () => {
    const rpc = vi.fn().mockResolvedValue({
      error: { message: 'Unauthorized: moderator access required' },
    });

    vi.doMock('../../lib/supabase', () => ({
      isSupabaseConfigured: true,
      supabase: { rpc },
    }));

    const { transitionIssueStatus } = await import('../moderationService');

    await expect(
      transitionIssueStatus('issue-1', 'reported', 'resolved', 'Done'),
    ).rejects.toThrow(/Cannot transition/i);
    expect(rpc).not.toHaveBeenCalled();

    await expect(
      transitionIssueStatus('issue-1', 'reported', 'acknowledged', 'Reviewed'),
    ).rejects.toThrow(/Unauthorized/i);
    expect(rpc).toHaveBeenCalledWith('moderator_transition_issue_status', {
      target_issue_id: 'issue-1',
      next_status: 'acknowledged',
      status_note: 'Reviewed',
    });
  });
});

describe('moderationService (local demo lifecycle)', () => {
  afterEach(() => {
    vi.resetModules();
    vi.restoreAllMocks();
  });

  it('transitions a demo issue through acknowledged -> in_progress -> resolved with history', async () => {
    vi.doMock('../../lib/supabase', () => ({
      isSupabaseConfigured: false,
      supabase: null,
    }));

    const { createIssue } = await import('../issuesService');
    const { transitionIssueStatus } = await import('../moderationService');

    const created = await createIssue({
      title: 'Broken drain cover near market',
      description: 'Metal grate over storm drain is bent and partially open.',
      category: 'drainage',
      latitude: 12.971,
      longitude: 77.64,
      location_label: 'Indiranagar Market',
      severity: 3,
    });

    const ack = await transitionIssueStatus(
      created.id,
      created.status,
      'acknowledged',
      'Reviewed by ward volunteer',
    );
    expect(ack.status).toBe('acknowledged');

    const prog = await transitionIssueStatus(
      created.id,
      ack.status,
      'in_progress',
      'Repair crew assigned',
    );
    expect(prog.status).toBe('in_progress');

    const res = await transitionIssueStatus(
      created.id,
      prog.status,
      'resolved',
      'Replaced damaged grate and cleared debris',
    );
    expect(res.status).toBe('resolved');
    expect(res.resolved_at).toBeTruthy();
    expect(res.resolution_note).toBe('Replaced damaged grate and cleared debris');
    expect(res.updates?.[0]?.new_status).toBe('resolved');
  });
});
