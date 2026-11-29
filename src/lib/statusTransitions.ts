import type { IssueStatus } from '../types/issue';

export interface ModeratorTransitionOption {
  nextStatus: 'acknowledged' | 'in_progress' | 'resolved';
  label: string;
  requiresNote: boolean;
  helperText: string;
}

const MODERATOR_TRANSITIONS: Record<IssueStatus, ModeratorTransitionOption[]> = {
  reported: [
    {
      nextStatus: 'acknowledged',
      label: 'Acknowledge issue',
      requiresNote: false,
      helperText: 'Marks that a community moderator has reviewed this report.',
    },
  ],
  acknowledged: [
    {
      nextStatus: 'in_progress',
      label: 'Mark in progress',
      requiresNote: false,
      helperText: 'Indicates repair or follow-up work is reported as underway.',
    },
  ],
  in_progress: [
    {
      nextStatus: 'resolved',
      label: 'Mark resolved',
      requiresNote: true,
      helperText:
        'Requires a resolution note summarizing the outcome or evidence.',
    },
  ],
  reopened: [
    {
      nextStatus: 'acknowledged',
      label: 'Re-acknowledge issue',
      requiresNote: false,
      helperText: 'Confirms a moderator has reviewed the reopened report.',
    },
    {
      nextStatus: 'in_progress',
      label: 'Mark in progress',
      requiresNote: false,
      helperText: 'Moves the reopened issue directly back to active work.',
    },
  ],
  resolved: [],
};

export function getAllowedModeratorTransitions(
  currentStatus: IssueStatus,
): ModeratorTransitionOption[] {
  return MODERATOR_TRANSITIONS[currentStatus] ?? [];
}

export function isValidModeratorTransition(
  currentStatus: IssueStatus,
  nextStatus: IssueStatus,
): boolean {
  return getAllowedModeratorTransitions(currentStatus).some(
    (opt) => opt.nextStatus === nextStatus,
  );
}

export function validateModeratorTransitionInput(
  currentStatus: IssueStatus,
  nextStatus: 'acknowledged' | 'in_progress' | 'resolved',
  note?: string,
): string | null {
  if (!isValidModeratorTransition(currentStatus, nextStatus)) {
    return `Cannot transition an issue from "${currentStatus}" to "${nextStatus}".`;
  }
  if (nextStatus === 'resolved' && (!note || note.trim().length < 5)) {
    return 'Please provide a resolution note (at least 5 characters) explaining how it was resolved.';
  }
  return null;
}
