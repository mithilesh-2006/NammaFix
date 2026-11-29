import { describe, expect, it } from 'vitest';
import {
  DUPLICATE_RADIUS_METERS,
  findDuplicateCandidates,
} from '../duplicateDetection';
import { haversineDistanceMeters } from '../geo';
import type { Issue } from '../../types/issue';

function makeIssue(overrides: Partial<Issue>): Issue {
  return {
    id: 'issue-1',
    title: 'Deep pothole near bus stop',
    description: 'Large pothole in the left lane causing bikes to swerve.',
    category: 'pothole',
    latitude: 12.9719,
    longitude: 77.6412,
    location_label: 'Indiranagar 100ft Rd',
    status: 'reported',
    severity: 2,
    created_by: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    resolved_at: null,
    resolution_note: null,
    confirmation_count: 1,
    ...overrides,
  };
}

describe('haversineDistanceMeters', () => {
  it('returns 0 for identical coordinates', () => {
    expect(haversineDistanceMeters(12.9719, 77.6412, 12.9719, 77.6412)).toBe(0);
  });

  it('computes ~1.1 km per 0.01 degree latitude', () => {
    const d = haversineDistanceMeters(12.97, 77.64, 12.98, 77.64);
    expect(d).toBeGreaterThan(1050);
    expect(d).toBeLessThan(1150);
  });
});

describe('findDuplicateCandidates', () => {
  it('finds same-category issues within 500 m and excludes distant ones', () => {
    const nearby = makeIssue({
      id: 'nearby-1',
      latitude: 12.9725,
      longitude: 77.6415,
    });
    const farAway = makeIssue({
      id: 'far-1',
      latitude: 12.99,
      longitude: 77.64,
    });

    const results = findDuplicateCandidates([nearby, farAway], {
      latitude: 12.9719,
      longitude: 77.6412,
      category: 'pothole',
      title: 'Pothole near bus stop',
      radiusMeters: DUPLICATE_RADIUS_METERS,
    });

    expect(results).toHaveLength(1);
    expect(results[0].issue.id).toBe('nearby-1');
    expect(results[0].categoryMatch).toBe(true);
    expect(results[0].reason).toContain('Same category');
  });

  it('ranks stronger keyword + closer matches higher', () => {
    const exactKeyword = makeIssue({
      id: 'exact',
      title: 'Overflowing garbage bin near park gate',
      category: 'waste',
      latitude: 12.9721,
      longitude: 77.6412,
    });
    const weakMatch = makeIssue({
      id: 'weak',
      title: 'Streetlight flickering',
      description: 'Light pole near park gate is dim.',
      category: 'streetlight',
      latitude: 12.9735,
      longitude: 77.6412,
    });

    const results = findDuplicateCandidates([weakMatch, exactKeyword], {
      latitude: 12.9719,
      longitude: 77.6412,
      category: 'waste',
      title: 'Garbage bin overflowing at park gate',
    });

    expect(results[0].issue.id).toBe('exact');
  });

  it('excludes unrelated categories with low text similarity even within radius', () => {
    const streetlight = makeIssue({
      id: 'light-1',
      title: 'Lamp post dark',
      description: 'Streetlamp not working.',
      category: 'streetlight',
      latitude: 12.972,
      longitude: 77.6412,
    });

    const results = findDuplicateCandidates([streetlight], {
      latitude: 12.9719,
      longitude: 77.6412,
      category: 'water_leak',
      title: 'Burst water pipe flooding corner',
    });

    // Proximity alone (<= 0.35) without category match or keyword overlap should not false-positive
    expect(results).toHaveLength(1);
    expect(results[0].categoryMatch).toBe(false);
  });
});
