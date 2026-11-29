export type IssueCategory =
  | 'pothole'
  | 'waste'
  | 'streetlight'
  | 'drainage'
  | 'water_leak'
  | 'other';

export type IssueStatus =
  | 'reported'
  | 'acknowledged'
  | 'in_progress'
  | 'resolved'
  | 'reopened';

export interface IssueMedia {
  id: string;
  issue_id: string;
  storage_path: string;
  content_type: string;
  created_at: string;
  /** Resolved public URL when available */
  public_url?: string;
}

export interface IssueUpdate {
  id: string;
  issue_id: string;
  actor_id: string | null;
  old_status: IssueStatus | null;
  new_status: IssueStatus;
  note: string | null;
  created_at: string;
}

export interface IssueConfirmation {
  id: string;
  issue_id: string;
  user_id: string | null;
  created_at: string;
}

export interface Issue {
  id: string;
  title: string;
  description: string;
  category: IssueCategory;
  latitude: number;
  longitude: number;
  location_label: string | null;
  status: IssueStatus;
  severity: number;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  resolved_at: string | null;
  resolution_note: string | null;
  /** Derived or aggregated count of community confirmations */
  confirmation_count: number;
  /** Whether the current visitor/user has already confirmed this issue */
  viewer_has_confirmed?: boolean;
  /** Explicit flag for clearly-labelled sample/demo records */
  is_sample?: boolean;
  /** Non-fatal warning if issue was saved but optional media upload failed */
  mediaWarning?: string;
  media?: IssueMedia[];
  updates?: IssueUpdate[];
}

export interface NewIssueInput {
  title: string;
  description: string;
  category: IssueCategory;
  latitude: number;
  longitude: number;
  location_label: string;
  severity: number;
  imageFile?: File | null;
}

export interface DuplicateCandidate {
  issue: Issue;
  distanceMeters: number;
  textSimilarity: number;
  categoryMatch: boolean;
  score: number;
  reason: string;
}

export type ReportingVariant = 'standard' | 'community_first';
