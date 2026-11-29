import { describe, expect, it } from 'vitest';
import { MAX_IMAGE_SIZE_BYTES } from '../constants';
import { validateNewIssue } from '../validation';

describe('validateNewIssue', () => {
  const validInput = {
    title: 'Deep pothole near bus stop',
    description: 'Large pothole in the left lane causing two-wheelers to swerve.',
    category: 'pothole' as const,
    latitude: 12.9719,
    longitude: 77.6412,
    location_label: 'Indiranagar 100ft Rd',
    severity: 2,
    imageFile: null,
  };

  it('returns no errors for valid input', () => {
    expect(validateNewIssue(validInput)).toEqual({});
  });

  it('validates title, description, and coordinates', () => {
    const errors = validateNewIssue({
      ...validInput,
      title: 'Hi',
      description: 'Too short',
      latitude: 120,
    });
    expect(errors.title).toBeDefined();
    expect(errors.description).toBeDefined();
    expect(errors.location).toBeDefined();
  });

  it('rejects unsupported image type and oversized files', () => {
    const badType = new File(['abc'], 'doc.pdf', { type: 'application/pdf' });
    expect(validateNewIssue({ ...validInput, imageFile: badType }).imageFile).toBeDefined();

    const oversized = new File(['a'], 'big.jpg', { type: 'image/jpeg' });
    Object.defineProperty(oversized, 'size', { value: MAX_IMAGE_SIZE_BYTES + 1 });
    expect(validateNewIssue({ ...validInput, imageFile: oversized }).imageFile).toBeDefined();
  });
});
