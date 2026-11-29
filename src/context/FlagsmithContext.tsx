import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  emitFlagsmithEvent,
  initFlagsmith,
  isFlagsmithConfigured,
  REPORTING_FLAG_KEY,
  resolveReportingVariant,
  type ExperimentEventName,
  type TrackedEventRecord,
} from '../lib/flagsmith';
import { getVisitorId } from '../lib/visitorSession';
import type { ReportingVariant } from '../types/issue';

interface FlagsmithContextValue {
  isConfigured: boolean;
  isReady: boolean;
  flagKey: string;
  visitorId: string;
  /** Variant assigned by Flagsmith (or default when unconfigured) */
  assignedVariant: ReportingVariant;
  /** Active variant in UI (equals assignedVariant unless demo preview override is active) */
  activeVariant: ReportingVariant;
  previewOverride: ReportingVariant | null;
  setPreviewOverride: (variant: ReportingVariant | null) => void;
  trackEvent: (
    event: ExperimentEventName,
    metadata?: Record<string, string | number | boolean>,
  ) => void;
  recentEvents: TrackedEventRecord[];
}

const FlagsmithContext = createContext<FlagsmithContextValue | null>(null);

export function FlagsmithProvider({ children }: { children: ReactNode }) {
  const [isReady, setIsReady] = useState(!isFlagsmithConfigured);
  const [assignedVariant, setAssignedVariant] = useState<ReportingVariant>(() =>
    resolveReportingVariant(),
  );
  const [previewOverride, setPreviewOverride] = useState<ReportingVariant | null>(null);
  const [recentEvents, setRecentEvents] = useState<TrackedEventRecord[]>([]);

  const visitorId = useMemo(() => getVisitorId(), []);

  useEffect(() => {
    let mounted = true;
    initFlagsmith(() => {
      if (!mounted) return;
      setAssignedVariant(resolveReportingVariant());
    }).finally(() => {
      if (!mounted) return;
      setAssignedVariant(resolveReportingVariant());
      setIsReady(true);
    });

    return () => {
      mounted = false;
    };
  }, []);

  const activeVariant = previewOverride ?? assignedVariant;

  const trackEvent = useCallback(
    (
      event: ExperimentEventName,
      metadata: Record<string, string | number | boolean> = {},
    ) => {
      const record = emitFlagsmithEvent(event, activeVariant, {
        ...metadata,
        is_preview_override: Boolean(previewOverride),
      });
      setRecentEvents((prev) => [record, ...prev].slice(0, 20));
    },
    [activeVariant, previewOverride],
  );

  const value = useMemo<FlagsmithContextValue>(
    () => ({
      isConfigured: isFlagsmithConfigured,
      isReady,
      flagKey: REPORTING_FLAG_KEY,
      visitorId,
      assignedVariant,
      activeVariant,
      previewOverride,
      setPreviewOverride,
      trackEvent,
      recentEvents,
    }),
    [
      isReady,
      visitorId,
      assignedVariant,
      activeVariant,
      previewOverride,
      trackEvent,
      recentEvents,
    ],
  );

  return <FlagsmithContext.Provider value={value}>{children}</FlagsmithContext.Provider>;
}

export function useFlagsmithExperiment(): FlagsmithContextValue {
  const ctx = useContext(FlagsmithContext);
  if (!ctx) {
    throw new Error('useFlagsmithExperiment must be used within FlagsmithProvider');
  }
  return ctx;
}
