import { afterEach, describe, expect, it, vi } from 'vitest';

describe('Flagsmith integration helpers', () => {
  afterEach(() => {
    vi.resetModules();
    vi.unstubAllEnvs();
  });

  it('defaults to community_first when Flagsmith is not configured', async () => {
    vi.stubEnv('VITE_FLAGSMITH_ENVIRONMENT_ID', '');
    const { resolveReportingVariant } = await import('../flagsmith');
    expect(resolveReportingVariant()).toBe('community_first');
  });

  it('returns standard when Flagsmith flag is disabled even if value is community_first', async () => {
    vi.stubEnv('VITE_FLAGSMITH_ENVIRONMENT_ID', 'env-test-123');
    vi.doMock('@flagsmith/flagsmith', () => ({
      default: {
        initialised: true,
        eventsEnabled: false,
        hasFeature: () => false,
        getValue: () => 'community_first',
        init: vi.fn().mockResolvedValue(undefined),
        trackEvent: vi.fn(),
      },
    }));

    const { resolveReportingVariant } = await import('../flagsmith');
    expect(resolveReportingVariant()).toBe('standard');
  });

  it('returns standard or community_first based on enabled multivariate value', async () => {
    vi.stubEnv('VITE_FLAGSMITH_ENVIRONMENT_ID', 'env-test-123');
    vi.doMock('@flagsmith/flagsmith', () => ({
      default: {
        initialised: true,
        eventsEnabled: false,
        hasFeature: () => true,
        getValue: () => 'standard',
        init: vi.fn().mockResolvedValue(undefined),
        trackEvent: vi.fn(),
      },
    }));

    const { resolveReportingVariant } = await import('../flagsmith');
    expect(resolveReportingVariant()).toBe('standard');
  });

  it('constructs non-PII event records with variant metadata', async () => {
    vi.stubEnv('VITE_FLAGSMITH_ENVIRONMENT_ID', '');
    const { emitFlagsmithEvent } = await import('../flagsmith');
    const record = emitFlagsmithEvent('issue_confirmed', 'standard', {
      issue_id: 'issue-123',
      source: 'dashboard',
    });

    expect(record.event).toBe('issue_confirmed');
    expect(record.variant).toBe('standard');
    expect(record.metadata).toEqual({
      issue_id: 'issue-123',
      source: 'dashboard',
      variant: 'standard',
    });
    expect(record.sentToFlagsmith).toBe(false);
  });
});
