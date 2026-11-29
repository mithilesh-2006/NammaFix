import type { IssueCategory, IssueStatus } from '../types/issue';

export interface CategoryMeta {
  value: IssueCategory;
  label: string;
  shortDescription: string;
}

export const ISSUE_CATEGORIES: CategoryMeta[] = [
  {
    value: 'pothole',
    label: 'Pothole / Road Damage',
    shortDescription: 'Road surface craters, broken asphalt, or sunken patches',
  },
  {
    value: 'waste',
    label: 'Overflowing Garbage',
    shortDescription: 'Uncollected waste, overflowing bins, or illegal dumping',
  },
  {
    value: 'streetlight',
    label: 'Broken Streetlight',
    shortDescription: 'Non-working streetlamps or dark public walkways',
  },
  {
    value: 'drainage',
    label: 'Blocked Drain',
    shortDescription: 'Clogged stormwater drains, waterlogging, or open grates',
  },
  {
    value: 'water_leak',
    label: 'Water Leak',
    shortDescription: 'Burst pipes, leaking public taps, or continuous seepage',
  },
  {
    value: 'other',
    label: 'Damaged Infrastructure / Other',
    shortDescription: 'Broken footpaths, railings, signage, or other civic issues',
  },
];

export const CATEGORY_MAP: Record<IssueCategory, CategoryMeta> = Object.fromEntries(
  ISSUE_CATEGORIES.map((cat) => [cat.value, cat]),
) as Record<IssueCategory, CategoryMeta>;

export interface StatusMeta {
  value: IssueStatus;
  label: string;
  description: string;
  badgeClasses: string;
  dotClasses: string;
}

export const ISSUE_STATUSES: StatusMeta[] = [
  {
    value: 'reported',
    label: 'Reported',
    description:
      'Submitted by a resident. This does not mean an authority has received or verified it.',
    badgeClasses: 'bg-amber-50 text-amber-900 border-amber-200',
    dotClasses: 'bg-amber-500',
  },
  {
    value: 'acknowledged',
    label: 'Acknowledged',
    description:
      'Reviewed or acknowledged by an authorized community moderator or partner.',
    badgeClasses: 'bg-sky-50 text-sky-900 border-sky-200',
    dotClasses: 'bg-sky-600',
  },
  {
    value: 'in_progress',
    label: 'In progress',
    description: 'Work is reported as underway.',
    badgeClasses: 'bg-indigo-50 text-indigo-900 border-indigo-200',
    dotClasses: 'bg-indigo-600',
  },
  {
    value: 'resolved',
    label: 'Resolved',
    description:
      'Marked resolved with a status note. Residents can reopen if the issue is still present.',
    badgeClasses: 'bg-emerald-50 text-emerald-900 border-emerald-200',
    dotClasses: 'bg-emerald-600',
  },
  {
    value: 'reopened',
    label: 'Reopened',
    description: 'Previously marked resolved, but reported as still present or recurring.',
    badgeClasses: 'bg-rose-50 text-rose-900 border-rose-200',
    dotClasses: 'bg-rose-600',
  },
];

export const STATUS_MAP: Record<IssueStatus, StatusMeta> = Object.fromEntries(
  ISSUE_STATUSES.map((status) => [status.value, status]),
) as Record<IssueStatus, StatusMeta>;

/** Default map center (Bengaluru civic center) used only when user location is unavailable */
export const DEFAULT_MAP_CENTER: [number, number] = [12.9716, 77.5946];
export const DEFAULT_MAP_ZOOM = 13;

export const SEVERITY_OPTIONS = [
  { value: 1, label: 'Low — Minor inconvenience' },
  { value: 2, label: 'Moderate — Disrupts daily movement' },
  { value: 3, label: 'High — Safety hazard or major blockage' },
] as const;

export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
