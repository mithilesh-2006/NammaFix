const VISITOR_STORAGE_KEY = 'nammafix_visitor_id';

function generateVisitorId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `nf_${crypto.randomUUID()}`;
  }
  return `nf_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Returns a stable, non-PII browser session identifier used for:
 * 1. Consistent Flagsmith experiment bucketing.
 * 2. Best-effort duplicate confirmation protection when user authentication
 *    is not enabled.
 */
export function getVisitorId(): string {
  if (typeof window === 'undefined') {
    return 'nf_ssr_visitor';
  }
  try {
    const existing = window.localStorage.getItem(VISITOR_STORAGE_KEY);
    if (existing && existing.length >= 8) {
      return existing;
    }
    const created = generateVisitorId();
    window.localStorage.setItem(VISITOR_STORAGE_KEY, created);
    return created;
  } catch {
    return generateVisitorId();
  }
}
