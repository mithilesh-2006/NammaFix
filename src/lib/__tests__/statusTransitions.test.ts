import { describe, expect, it } from 'vitest';
import {
  getAllowedModeratorTransitions,
  isValidModeratorTransition,
  validateModeratorTransitionInput,
} from '../statusTransitions';

describe('statusTransitions', () => {
  it('allows documented lifecycle transitions', () => {
    expect(isValidModeratorTransition('reported', 'acknowledged')).toBe(true);
    expect(isValidModeratorTransition('acknowledged', 'in_progress')).toBe(true);
    expect(isValidModeratorTransition('in_progress', 'resolved')).toBe(true);
    expect(isValidModeratorTransition('reopened', 'acknowledged')).toBe(true);
    expect(isValidModeratorTransition('reopened', 'in_progress')).toBe(true);
  });

  it('rejects invalid or skipped lifecycle transitions', () => {
    expect(isValidModeratorTransition('reported', 'resolved')).toBe(false);
    expect(isValidModeratorTransition('reported', 'in_progress')).toBe(false);
    expect(isValidModeratorTransition('resolved', 'acknowledged')).toBe(false);
    expect(isValidModeratorTransition('acknowledged', 'acknowledged')).toBe(false);
    expect(getAllowedModeratorTransitions('resolved')).toEqual([]);
  });

  it('requires a resolution note when marking an issue resolved', () => {
    expect(
      validateModeratorTransitionInput('in_progress', 'resolved', ''),
    ).toMatch(/resolution note/i);
    expect(
      validateModeratorTransitionInput('in_progress', 'resolved', 'ok'),
    ).toMatch(/resolution note/i);
    expect(
      validateModeratorTransitionInput(
        'in_progress',
        'resolved',
        'Patchwork completed and road surface leveled.',
      ),
    ).toBeNull();
    expect(
      validateModeratorTransitionInput('reported', 'acknowledged', ''),
    ).toBeNull();
  });
});
