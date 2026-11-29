# NammaFix Data Schema

## Status and authority

The schema below is aligned with `supabase/migrations/001_initial_schema.sql` and `supabase/migrations/002_moderation_and_security.sql`. Treat deployed migrations as authoritative.
Additional implementation objects across migrations:
- `issues.is_sample` (`boolean`, default `false`) — explicitly flags demo/seed records.
- `issues.client_token` (`text`, nullable) — optional session token for rate-limiting anonymous submissions.
- `issue_confirmations.client_token` (`text`, nullable) — supports duplicate-confirmation protection per browser session when Supabase Auth is not active.
- `public.moderators` (`user_id` PK -> `auth.users(id)`, `role` in `'moderator' | 'admin'`, `created_at`) — server-verifiable moderator allowlist; readable only for `auth.uid() = user_id` and writable only by the project owner/service role.
- `public.moderator_transition_issue_status(target_issue_id, next_status, status_note)` — `SECURITY DEFINER` RPC enforcing moderator authorization, valid lifecycle transitions, required resolution notes, and atomic `issue_updates` logging.

## Proposed entities

### `issues`
One community issue represents a distinct civic problem at a location.

| Field | Proposed type | Required | Meaning |
|---|---|---:|---|
| `id` | UUID | Yes | Primary key |
| `title` | text | Yes | Short issue summary |
| `description` | text | Yes | Details supplied by reporter |
| `category` | text/enum | Yes | Controlled issue category |
| `latitude` | numeric | Yes | Issue latitude |
| `longitude` | numeric | Issue longitude |
| `location_label` | text | No | Human-readable location, if safe |
| `status` | text/enum | Yes | Current lifecycle status |
| `severity` | integer | Yes | Proposed bounded priority input; define allowed range in migration |
| `created_by` | UUID | No | Authenticated reporter, if auth is enabled |
| `created_at` | timestamptz | Yes | Creation timestamp |
| `updated_at` | timestamptz | Yes | Last update timestamp |
| `resolved_at` | timestamptz | No | Time marked resolved |
| `resolution_note` | text | No | Explanation/evidence summary for resolution |

### `issue_confirmations`
One resident's confirmation of an issue.

| Field | Proposed type | Required | Meaning |
|---|---|---:|---|
| `id` | UUID | Yes | Primary key |
| `issue_id` | UUID | Yes | Foreign key to `issues.id` |
| `user_id` | UUID | Conditional | Authenticated user ID, if auth is enabled |
| `created_at` | timestamptz | Yes | Confirmation timestamp |

Proposed constraint: when authenticated identity is available, prevent the same user from confirming the same issue more than once (`issue_id`, `user_id` unique). If anonymous confirmations are allowed, define rate limiting and abuse controls before implementation.

### `issue_updates`
Append-only history of status or moderator updates.

| Field | Proposed type | Required | Meaning |
|---|---|---:|---|
| `id` | UUID | Yes | Primary key |
| `issue_id` | UUID | Yes | Foreign key to `issues.id` |
| `actor_id` | UUID | No | User/moderator responsible, if known |
| `old_status` | text/enum | No | Previous status |
| `new_status` | text/enum | No | New status |
| `note` | text | No | Update explanation |
| `created_at` | timestamptz | Yes | Update timestamp |

### `issue_media` (optional MVP extension)
Use only if image upload is implemented.

| Field | Proposed type | Required | Meaning |
|---|---|---:|---|
| `id` | UUID | Yes | Primary key |
| `issue_id` | UUID | Yes | Foreign key to `issues.id` |
| `storage_path` | text | Yes | Storage object path; not a secret URL |
| `content_type` | text | Yes | Validated media type |
| `created_at` | timestamptz | Yes | Upload timestamp |

## Proposed categories
Use a controlled set and keep the UI labels consistent:
- `pothole`
- `waste`
- `streetlight`
- `drainage`
- `water_leak`
- `other`

These are proposed values. Confirm them in the actual enum/check constraint before use.

## Proposed statuses
- `reported`
- `acknowledged`
- `in_progress`
- `resolved`
- `reopened`

Status meanings:
- `reported`: submitted by a resident; not yet independently acknowledged.
- `acknowledged`: issue has been reviewed or acknowledged by an authorized moderator/partner.
- `in_progress`: work is reported as underway by a permitted actor.
- `resolved`: marked resolved; use a defined verification process before calling it verified.
- `reopened`: previously resolved but reported as still present or recurring.

Do not label an issue “officially acknowledged” or “officially resolved” unless an authorized source or integration supports that claim.

## Priority calculation (proposed)
A simple MVP score may combine:
- number of unique confirmations,
- user-selected severity,
- issue age.

Do not invent a numeric formula in code or UI without documenting it. If implemented, document the exact formula, bounds, tie-breaking, and abuse protections here. A score is a triage aid, not an official municipal priority.

## Duplicate grouping
A duplicate suggestion may use:
- same or compatible category,
- distance within a configurable radius,
- text similarity (optional).

The radius and similarity threshold are not specified here. Choose, test, and document them before describing duplicate detection as reliable. A suggestion must not silently merge reports without user or moderator review.

## Experiment event definitions (proposed)
The following event names are suggestions. Confirm the exact configured Flagsmith event names and payload schema in the implementation.

| Event | Trigger | Suggested non-sensitive properties |
|---|---|---|
| `issue_report_submitted` | A report is successfully saved | `issue_id`, `category`, `variant` |
| `issue_confirmed` | A confirmation is successfully saved | `issue_id`, `variant` |
| `duplicate_suggestion_shown` | Duplicate suggestions are displayed | `suggestion_count`, `variant` |
| `duplicate_report_linked` | User chooses an existing issue instead of creating a new one | `existing_issue_id`, `variant` |

Do not send names, email addresses, phone numbers, exact home addresses, report descriptions, or image URLs to analytics unless a documented, consented, necessary use case exists.

## Security and data integrity
- Use foreign keys for relationships.
- Validate latitude/longitude bounds.
- Validate categories and statuses server-side.
- Use Row Level Security when using Supabase; define policies based on actual roles and access needs.
- Do not allow arbitrary clients to update moderation-only fields.
- Use server-side authorization for status changes.
- Store images in a controlled bucket and validate file type/size.
- Avoid exposing precise reporter identity in public issue records.
- Add indexes for actual query patterns (for example, status/category and geospatial lookup) after verifying the database extension and query design.
