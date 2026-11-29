import { SAMPLE_ISSUES } from '../data/sampleIssues';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { getVisitorId } from '../lib/visitorSession';
import type { Issue, IssueMedia, IssueUpdate, NewIssueInput } from '../types/issue';

const MEDIA_BUCKET = 'issue-media';

// In-memory store used ONLY when Supabase is not configured
let sampleStore: Issue[] = structuredClone(SAMPLE_ISSUES);

interface RawIssueRow {
  id: string;
  title: string;
  description: string;
  category: Issue['category'];
  latitude: number | string;
  longitude: number | string;
  location_label: string | null;
  status: Issue['status'];
  severity: number;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  resolved_at: string | null;
  resolution_note: string | null;
  is_sample?: boolean;
  issue_confirmations?: Array<{ id: string; client_token: string | null; user_id: string | null }>;
  issue_media?: IssueMedia[];
  issue_updates?: IssueUpdate[];
}

function mapRawIssue(row: RawIssueRow, visitorId: string, currentUserId: string | null): Issue {
  const confirmations = row.issue_confirmations ?? [];
  const viewerHasConfirmed = confirmations.some(
    (c) =>
      (currentUserId && c.user_id === currentUserId) ||
      (c.client_token && c.client_token === visitorId),
  );

  const media: IssueMedia[] = (row.issue_media ?? []).map((item) => {
    if (!supabase) return item;
    const { data } = supabase.storage.from(MEDIA_BUCKET).getPublicUrl(item.storage_path);
    return {
      ...item,
      public_url: data.publicUrl,
    };
  });

  const updates = [...(row.issue_updates ?? [])].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
  );

  return {
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category,
    latitude: Number(row.latitude),
    longitude: Number(row.longitude),
    location_label: row.location_label,
    status: row.status,
    severity: row.severity,
    created_by: row.created_by,
    created_at: row.created_at,
    updated_at: row.updated_at,
    resolved_at: row.resolved_at,
    resolution_note: row.resolution_note,
    confirmation_count: confirmations.length,
    viewer_has_confirmed: viewerHasConfirmed,
    is_sample: Boolean(row.is_sample),
    media,
    updates,
  };
}

export async function fetchIssues(): Promise<Issue[]> {
  if (!isSupabaseConfigured || !supabase) {
    return structuredClone(sampleStore);
  }

  const visitorId = getVisitorId();
  const { data: authData } = await supabase.auth.getUser();
  const currentUserId = authData.user?.id ?? null;

  const { data, error } = await supabase
    .from('issues')
    .select(
      `
      *,
      issue_confirmations ( id, client_token, user_id ),
      issue_media ( id, issue_id, storage_path, content_type, created_at )
    `,
    )
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`Failed to load issues: ${error.message}`);
  }

  return (data as RawIssueRow[]).map((row) => mapRawIssue(row, visitorId, currentUserId));
}

export async function fetchIssueById(issueId: string): Promise<Issue | null> {
  if (!isSupabaseConfigured || !supabase) {
    const found = sampleStore.find((item) => item.id === issueId);
    return found ? structuredClone(found) : null;
  }

  const visitorId = getVisitorId();
  const { data: authData } = await supabase.auth.getUser();
  const currentUserId = authData.user?.id ?? null;

  const { data, error } = await supabase
    .from('issues')
    .select(
      `
      *,
      issue_confirmations ( id, client_token, user_id ),
      issue_media ( id, issue_id, storage_path, content_type, created_at ),
      issue_updates ( id, issue_id, actor_id, old_status, new_status, note, created_at )
    `,
    )
    .eq('id', issueId)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to load issue details: ${error.message}`);
  }

  if (!data) return null;
  return mapRawIssue(data as RawIssueRow, visitorId, currentUserId);
}

export async function createIssue(input: NewIssueInput): Promise<Issue> {
  if (!isSupabaseConfigured || !supabase) {
    const nowIso = new Date().toISOString();
    const id = `local-${Date.now().toString(36)}`;
    const newIssue: Issue = {
      id,
      title: input.title.trim(),
      description: input.description.trim(),
      category: input.category,
      latitude: Number(input.latitude.toFixed(6)),
      longitude: Number(input.longitude.toFixed(6)),
      location_label: input.location_label.trim() || null,
      status: 'reported',
      severity: input.severity,
      created_by: null,
      created_at: nowIso,
      updated_at: nowIso,
      resolved_at: null,
      resolution_note: null,
      confirmation_count: 0,
      viewer_has_confirmed: false,
      is_sample: true,
      updates: [
        {
          id: `upd-${Date.now()}`,
          issue_id: id,
          actor_id: null,
          old_status: null,
          new_status: 'reported',
          note: 'Issue reported by resident (local demo session).',
          created_at: nowIso,
        },
      ],
    };
    sampleStore = [newIssue, ...sampleStore];
    return structuredClone(newIssue);
  }

  const { data: authData } = await supabase.auth.getUser();
  const currentUserId = authData.user?.id ?? null;

  const { data: inserted, error: insertError } = await supabase
    .from('issues')
    .insert({
      title: input.title.trim(),
      description: input.description.trim(),
      category: input.category,
      latitude: Number(input.latitude.toFixed(6)),
      longitude: Number(input.longitude.toFixed(6)),
      location_label: input.location_label.trim() || null,
      status: 'reported',
      severity: input.severity,
      created_by: currentUserId,
      is_sample: false,
    })
    .select('*')
    .single();

  if (insertError || !inserted) {
    throw new Error(insertError?.message || 'Could not save the issue report.');
  }

  let mediaWarning: string | undefined;

  if (input.imageFile) {
    const ext = input.imageFile.name.split('.').pop()?.toLowerCase() || 'jpg';
    const safeExt = ['jpg', 'jpeg', 'png', 'webp'].includes(ext) ? ext : 'jpg';
    const storagePath = `${inserted.id}/${Date.now()}.${safeExt}`;

    const { error: uploadError } = await supabase.storage
      .from(MEDIA_BUCKET)
      .upload(storagePath, input.imageFile, {
        contentType: input.imageFile.type,
        upsert: false,
      });

    if (uploadError) {
      mediaWarning = `Your report was saved, but the optional photo could not be uploaded (${uploadError.message}).`;
    } else {
      const { error: mediaError } = await supabase.from('issue_media').insert({
        issue_id: inserted.id,
        storage_path: storagePath,
        content_type: input.imageFile.type,
      });

      if (mediaError) {
        mediaWarning = `Your report was saved, but photo metadata could not be recorded (${mediaError.message}).`;
      }
    }
  }

  const fullIssue = await fetchIssueById(inserted.id);
  if (!fullIssue) {
    throw new Error('Issue was saved but could not be reloaded.');
  }
  return mediaWarning ? { ...fullIssue, mediaWarning } : fullIssue;
}

export async function confirmIssue(issueId: string): Promise<{ alreadyConfirmed: boolean }> {
  if (!isSupabaseConfigured || !supabase) {
    const target = sampleStore.find((item) => item.id === issueId);
    if (!target) throw new Error('Issue not found.');
    if (target.viewer_has_confirmed) {
      return { alreadyConfirmed: true };
    }
    target.confirmation_count += 1;
    target.viewer_has_confirmed = true;
    return { alreadyConfirmed: false };
  }

  const visitorId = getVisitorId();
  const { data: authData } = await supabase.auth.getUser();
  const currentUserId = authData.user?.id ?? null;

  const { error } = await supabase.from('issue_confirmations').insert({
    issue_id: issueId,
    user_id: currentUserId,
    client_token: visitorId,
  });

  if (error) {
    // PostgreSQL unique_violation
    if (error.code === '23505') {
      return { alreadyConfirmed: true };
    }
    throw new Error(`Could not save your confirmation: ${error.message}`);
  }

  return { alreadyConfirmed: false };
}

export async function reopenIssue(issueId: string, note: string): Promise<Issue> {
  if (!isSupabaseConfigured || !supabase) {
    const target = sampleStore.find((item) => item.id === issueId);
    if (!target || target.status !== 'resolved') {
      throw new Error('Only resolved issues can be reopened.');
    }
    const nowIso = new Date().toISOString();
    target.status = 'reopened';
    target.resolved_at = null;
    target.updated_at = nowIso;
    target.updates = [
      {
        id: `upd-${Date.now()}`,
        issue_id: issueId,
        actor_id: null,
        old_status: 'resolved',
        new_status: 'reopened',
        note: note.trim() || 'Resident reported issue is still present.',
        created_at: nowIso,
      },
      ...(target.updates ?? []),
    ];
    return structuredClone(target);
  }

  const { error } = await supabase.rpc('reopen_resolved_issue', {
    target_issue_id: issueId,
    reopen_note: note.trim() || 'Resident reported issue is still present.',
  });

  if (error) {
    throw new Error(`Could not reopen issue: ${error.message}`);
  }

  const updated = await fetchIssueById(issueId);
  if (!updated) throw new Error('Issue reopened but could not be reloaded.');
  return updated;
}

/**
 * Used ONLY in local demo mode when Supabase is not configured.
 */
export function applyDemoModeratorTransition(
  issueId: string,
  nextStatus: 'acknowledged' | 'in_progress' | 'resolved',
  note?: string,
): Issue {
  const target = sampleStore.find((item) => item.id === issueId);
  if (!target) {
    throw new Error('Issue not found.');
  }
  const nowIso = new Date().toISOString();
  const oldStatus = target.status;
  const cleanedNote =
    note?.trim() ||
    (nextStatus === 'acknowledged'
      ? 'Acknowledged by community moderator (local demo).'
      : nextStatus === 'in_progress'
        ? 'Marked in progress by community moderator (local demo).'
        : 'Marked resolved (local demo).');

  target.status = nextStatus;
  target.updated_at = nowIso;
  if (nextStatus === 'resolved') {
    target.resolved_at = nowIso;
    target.resolution_note = cleanedNote;
  } else if (oldStatus === 'reopened') {
    target.resolved_at = null;
  }

  target.updates = [
    {
      id: `upd-${Date.now()}`,
      issue_id: issueId,
      actor_id: null,
      old_status: oldStatus,
      new_status: nextStatus,
      note: cleanedNote,
      created_at: nowIso,
    },
    ...(target.updates ?? []),
  ];

  return structuredClone(target);
}
