import flagsmith from '@flagsmith/flagsmith';
import { getVisitorId } from './visitorSession';
import type { ReportingVariant } from '../types/issue';

export const REPORTING_FLAG_KEY =
  import.meta.env.VITE_FLAGSMITH_REPORTING_FLAG?.trim() || 'community_first_reporting';

const environmentID = import.meta.env.VITE_FLAGSMITH_ENVIRONMENT_ID?.trim() || '';
const apiUrl = import.meta.env.VITE_FLAGSMITH_API?.trim() || undefined;

export const isFlagsmithConfigured = Boolean(environmentID);

export type ExperimentEventName =
  | 'issue_report_submitted'
  | 'issue_confirmed'
  | 'duplicate_suggestion_shown'
  | 'duplicate_report_linked';

export interface TrackedEventRecord {
  id: string;
  event: ExperimentEventName;
  variant: ReportingVariant;
  metadata: Record<string, string | number | boolean>;
  timestamp: string;
  sentToFlagsmith: boolean;
}

let initPromise: Promise<void> | null = null;

export function initFlagsmith(onFlagsChange?: () => void): Promise<void> {
  if (!isFlagsmithConfigured) {
    return Promise.resolve();
  }
  if (initPromise) {
    return initPromise;
  }

  initPromise = flagsmith
    .init({
      environmentID,
      ...(apiUrl ? { api: apiUrl } : {}),
      identity: getVisitorId(),
      cacheFlags: true,
      enableAnalytics: true,
      enableEvents: true,
      onChange: () => {
        onFlagsChange?.();
      },
    })
    .catch((err) => {
      initPromise = null;
      console.warn('Flagsmith initialization failed; falling back to default variant.', err);
    });

  return initPromise;
}

export function resolveReportingVariant(): ReportingVariant {
  if (!isFlagsmithConfigured || !flagsmith.initialised) {
    return 'community_first';
  }

  const enabled = flagsmith.hasFeature(REPORTING_FLAG_KEY, {
    fallback: false,
    skipAnalytics: true,
  });
  if (!enabled) {
    return 'standard';
  }

  const rawValue = flagsmith.getValue(REPORTING_FLAG_KEY, {
    fallback: null,
    skipAnalytics: true,
  });

  if (typeof rawValue === 'string') {
    const normalized = rawValue.trim().toLowerCase();
    if (normalized === 'standard' || normalized === 'variant_a' || normalized === 'a') {
      return 'standard';
    }
    if (
      normalized === 'community_first' ||
      normalized === 'variant_b' ||
      normalized === 'b'
    ) {
      return 'community_first';
    }
  }

  return 'community_first';
}

export function emitFlagsmithEvent(
  event: ExperimentEventName,
  variant: ReportingVariant,
  metadata: Record<string, string | number | boolean> = {},
): TrackedEventRecord {
  const safeMetadata: Record<string, string | number | boolean> = {
    ...metadata,
    variant,
  };

  let sentToFlagsmith = false;
  if (isFlagsmithConfigured && flagsmith.initialised && flagsmith.eventsEnabled) {
    try {
      flagsmith.trackEvent(event, {
        identifier: getVisitorId(),
        value: 1,
        metadata: safeMetadata,
      });
      sentToFlagsmith = true;
    } catch (err) {
      console.warn(`Flagsmith trackEvent("${event}") failed:`, err);
    }
  }

  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    event,
    variant,
    metadata: safeMetadata,
    timestamp: new Date().toISOString(),
    sentToFlagsmith,
  };
}
