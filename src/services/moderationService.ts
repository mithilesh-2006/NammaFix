import type { User } from '@supabase/supabase-js';
import { validateModeratorTransitionInput } from '../lib/statusTransitions';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { Issue, IssueStatus } from '../types/issue';
import { fetchIssueById, applyDemoModeratorTransition } from './issuesService';

export interface ModeratorAuthState {
  user: User | null;
  isModerator: boolean;
  role: 'moderator' | 'admin' | null;
}

export async function checkModeratorRole(userId: string): Promise<'moderator' | 'admin' | null> {
  if (!isSupabaseConfigured || !supabase) {
    return null;
  }

  const { data, error } = await supabase
    .from('moderators')
    .select('role')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    throw new Error(`Unable to verify moderator permissions: ${error.message}`);
  }

  if (!data || (data.role !== 'moderator' && data.role !== 'admin')) {
    return null;
  }
  return data.role;
}

export async function getModeratorAuthState(): Promise<ModeratorAuthState> {
  if (!isSupabaseConfigured || !supabase) {
    return { user: null, isModerator: false, role: null };
  }

  const { data, error } = await supabase.auth.getSession();
  if (error) {
    throw new Error(`Session check failed: ${error.message}`);
  }

  const user = data.session?.user ?? null;
  if (!user) {
    return { user: null, isModerator: false, role: null };
  }

  const role = await checkModeratorRole(user.id);
  return {
    user,
    isModerator: role !== null,
    role,
  };
}

export async function signInModerator(
  email: string,
  password: string,
): Promise<ModeratorAuthState> {
  const trimmedEmail = email.trim();
  if (!trimmedEmail || !password) {
    throw new Error('Please enter both email and password.');
  }

  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase authentication is not configured in this environment.');
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: trimmedEmail,
    password,
  });

  if (error) {
    throw new Error(error.message || 'Sign-in failed. Please check your credentials.');
  }

  const user = data.user;
  if (!user) {
    throw new Error('Sign-in did not return an active user session.');
  }

  const role = await checkModeratorRole(user.id);
  return {
    user,
    isModerator: role !== null,
    role,
  };
}

export async function signOutModerator(): Promise<void> {
  if (!isSupabaseConfigured || !supabase) return;
  const { error } = await supabase.auth.signOut();
  if (error) {
    throw new Error(`Sign-out failed: ${error.message}`);
  }
}

export async function transitionIssueStatus(
  issueId: string,
  currentStatus: IssueStatus,
  nextStatus: 'acknowledged' | 'in_progress' | 'resolved',
  note?: string,
): Promise<Issue> {
  const validationError = validateModeratorTransitionInput(
    currentStatus,
    nextStatus,
    note,
  );
  if (validationError) {
    throw new Error(validationError);
  }

  if (!isSupabaseConfigured || !supabase) {
    return applyDemoModeratorTransition(issueId, nextStatus, note);
  }

  const { error } = await supabase.rpc('moderator_transition_issue_status', {
    target_issue_id: issueId,
    next_status: nextStatus,
    status_note: note?.trim() || null,
  });

  if (error) {
    throw new Error(error.message || 'Status update failed.');
  }

  const updated = await fetchIssueById(issueId);
  if (!updated) {
    throw new Error('Status updated, but the issue could not be reloaded.');
  }
  return updated;
}
