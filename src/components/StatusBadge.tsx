import { STATUS_MAP } from '../lib/constants';
import type { IssueStatus } from '../types/issue';

interface StatusBadgeProps {
  status: IssueStatus;
  showDescription?: boolean;
}

export function StatusBadge({ status, showDescription = false }: StatusBadgeProps) {
  const meta = STATUS_MAP[status];

  return (
    <span className="inline-flex flex-col gap-1">
      <span
        title={meta.description}
        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${meta.badgeClasses}`}
      >
        <span className={`h-2 w-2 rounded-full ${meta.dotClasses}`} aria-hidden="true" />
        <span>{meta.label}</span>
      </span>
      {showDescription && (
        <span className="text-xs text-slate-600">{meta.description}</span>
      )}
    </span>
  );
}
