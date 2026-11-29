import {
  ALLOWED_IMAGE_TYPES,
  ISSUE_CATEGORIES,
  MAX_IMAGE_SIZE_BYTES,
} from './constants';
import type { NewIssueInput } from '../types/issue';

export type ValidationErrors = Partial<Record<keyof NewIssueInput | 'location', string>>;

const VALID_CATEGORIES = new Set(ISSUE_CATEGORIES.map((c) => c.value));

export function validateNewIssue(input: NewIssueInput): ValidationErrors {
  const errors: ValidationErrors = {};

  const title = input.title.trim();
  if (title.length < 5) {
    errors.title = 'Please enter a short summary of at least 5 characters.';
  } else if (title.length > 120) {
    errors.title = 'Title must be 120 characters or fewer.';
  }

  const description = input.description.trim();
  if (description.length < 15) {
    errors.description =
      'Please describe the issue in at least 15 characters (e.g., landmark, size, or impact).';
  } else if (description.length > 2000) {
    errors.description = 'Description must be 2,000 characters or fewer.';
  }

  if (!VALID_CATEGORIES.has(input.category)) {
    errors.category = 'Please choose a valid issue category.';
  }

  if (
    !Number.isFinite(input.latitude) ||
    !Number.isFinite(input.longitude) ||
    input.latitude < -90 ||
    input.latitude > 90 ||
    input.longitude < -180 ||
    input.longitude > 180
  ) {
    errors.location = 'Please select a valid location on the map or enter coordinates.';
  }

  const label = input.location_label.trim();
  if (label.length > 120) {
    errors.location_label = 'Location label must be 120 characters or fewer.';
  }

  if (!Number.isInteger(input.severity) || input.severity < 1 || input.severity > 3) {
    errors.severity = 'Please select an impact level.';
  }

  if (input.imageFile) {
    if (!ALLOWED_IMAGE_TYPES.includes(input.imageFile.type as (typeof ALLOWED_IMAGE_TYPES)[number])) {
      errors.imageFile = 'Only JPEG, PNG, or WebP images are supported.';
    } else if (input.imageFile.size > MAX_IMAGE_SIZE_BYTES) {
      errors.imageFile = 'Image must be 5 MB or smaller.';
    }
  }

  return errors;
}
