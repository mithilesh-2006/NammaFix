import {
  AlertTriangle,
  Droplets,
  Lightbulb,
  Trash2,
  Waves,
  Wrench,
} from 'lucide-react';
import { CATEGORY_MAP } from '../lib/constants';
import type { IssueCategory } from '../types/issue';

const CATEGORY_ICONS: Record<IssueCategory, typeof AlertTriangle> = {
  pothole: AlertTriangle,
  waste: Trash2,
  streetlight: Lightbulb,
  drainage: Waves,
  water_leak: Droplets,
  other: Wrench,
};

export function CategoryBadge({ category }: { category: IssueCategory }) {
  const meta = CATEGORY_MAP[category];
  const Icon = CATEGORY_ICONS[category];

  return (
    <span className="inline-flex items-center gap-1.5 rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
      <Icon className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
      <span>{meta.label}</span>
    </span>
  );
}
