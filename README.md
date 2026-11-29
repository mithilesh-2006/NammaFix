# NammaFix

**NammaFix** is a community-powered civic issue reporting and resolution-tracking project.

It aims to help residents report local problems—such as potholes, overflowing waste, broken streetlights, and blocked drains—while reducing duplicate reports and making community status updates easier to follow.

> Project status: Hackathon MVP in planning/development. Verify the repository before describing any feature as implemented.

## Problem

Residents may report the same civic issue independently and then have little visibility into whether others reported it, whether it was acknowledged, or whether it was resolved. NammaFix aims to turn individual reports into shared community issues with confirmations and a transparent status history.

## MVP scope

Planned core flow:
1. Submit a civic issue with category, description, and location.
2. Browse existing community issues.
3. Find likely similar issues and encourage confirmation rather than duplicate submission.
4. Confirm that an issue exists.
5. View status and updates.
6. Run a Flagsmith experiment comparing the standard reporting flow with a community-first flow.

## Experiment

**Hypothesis:** Showing nearby existing issues before a resident submits a new report will increase useful community contributions and reduce duplicate reports.

- **Variant A:** Standard report form.
- **Variant B:** Nearby issue discovery, confirmation, and new-report option.
- **Primary metric (proposed):** useful contributions per eligible visitor (new report or confirmation).
- **Secondary metric (proposed):** duplicate reports per eligible visitor.

Metric definitions and event payloads must be finalized in the implementation and documented before running the experiment. Do not report simulated traffic as real traffic.

## Proposed technology stack

These are initial assumptions, not verified implementation facts:
- React + Vite
- TypeScript
- Tailwind CSS
- Supabase for database/auth/storage
- Leaflet + OpenStreetMap for map display
- Flagsmith for feature flags and experimentation
- Vercel for hosting

Confirm the actual dependencies and configuration in `package.json` and project files.

## Setup

Verified package manager and scripts (`package.json` + `package-lock.json`):

```bash
npm install
npm run dev
```

Available verification commands:
- `npm run typecheck` — TypeScript check (`tsc --noEmit`)
- `npm run lint` — ESLint (`eslint .`)
- `npm test` — Vitest unit tests (`vitest run`)
- `npm run build` — Production build (`tsc -b && vite build`)

## Configuration

Copy `.env.example` to `.env` and fill in your public client-side keys (never commit `.env` or any `service_role` key):

- `VITE_SUPABASE_URL` — Supabase project URL
- `VITE_SUPABASE_ANON_KEY` — Supabase public anon key
- `VITE_FLAGSMITH_ENVIRONMENT_ID` — Flagsmith client-side Environment ID
- `VITE_FLAGSMITH_API` *(optional)* — Custom Flagsmith API URL if self-hosted
- `VITE_FLAGSMITH_REPORTING_FLAG` *(optional, defaults to `community_first_reporting`)* — Flagsmith feature flag key

If Supabase or Flagsmith environment variables are omitted, the app runs in a clearly labelled local demo mode using sample records in `src/data/sampleIssues.ts`.

### Supabase database setup
1. Run `supabase/migrations/001_initial_schema.sql` in the Supabase SQL Editor (creates `issues`, `issue_confirmations`, `issue_updates`, `issue_media`, RLS policies, triggers, `reopen_resolved_issue` RPC, and the `issue-media` storage bucket).
2. Run `supabase/migrations/002_moderation_and_security.sql` in the Supabase SQL Editor (adds `public.moderators`, `is_moderator()`, atomic `moderator_transition_issue_status` RPC, submission/confirmation rate-limiting triggers, and tightened `issue_media` / `storage.objects` policies).
3. *(Optional)* Run `supabase/seed.sql` to insert clearly labelled sample neighborhood issues (`is_sample = true`).

### Moderator authentication & authorizing the first moderator
- Ordinary residents do **not** need an account to browse, report, or confirm issues.
- Moderators sign in at `/moderator/login` using Supabase Auth (Email/Password) and access the triage dashboard at `/moderator`.
- Ensure **Email** provider is enabled in Supabase **Authentication → Providers**.
- There is intentionally **no** public moderator signup form. To authorize the first moderator:
  1. Create a user in Supabase **Authentication → Users** (or register a user via Supabase Auth).
  2. Copy that user's UUID and run the following in the Supabase **SQL Editor**:
     ```sql
     insert into public.moderators (user_id, role)
     values ('<USER_UUID_HERE>', 'moderator');
     ```
  3. Sign in at `/moderator/login` with that email and password.

### Testing the moderator workflow
- **With Supabase:** Sign in as an authorized moderator at `/moderator/login`, select an issue, add an optional note (required when resolving), and transition `Reported → Acknowledged → In progress → Resolved`. Verify the timestamped entry appears in **Status update history** on both `/moderator` and `/issues/:id`.
- **Without Supabase (local demo mode):** Visit `/moderator/login` and click **Enter Local Demo Moderator Preview** to test transitions against in-memory sample data.

### Flagsmith experiment setup
1. Create a feature flag named `community_first_reporting` in your Flagsmith environment (or set `VITE_FLAGSMITH_REPORTING_FLAG`).
2. Configure multivariate/split or boolean variants:
   - Variant A (`standard` / disabled): Direct reporting form.
   - Variant B (`community_first` / enabled): Nearby issue discovery (500 m radius) before creating a new report.
3. Events emitted by the app via `flagsmith.trackEvent` (non-PII):
   - `issue_report_submitted`
   - `issue_confirmed`
   - `duplicate_suggestion_shown`
   - `duplicate_report_linked`

## Data model

See [`docs/SCHEMA.md`](docs/SCHEMA.md). The schema document describes a proposed MVP model; actual migrations and generated types are authoritative for the deployed database.

## UI and content conventions

See [`docs/STYLE.md`](docs/STYLE.md).

## Deployment

See [`skills/deploy/SKILL.md`](skills/deploy/SKILL.md). Deployment instructions are intentionally conditional: verify the hosting project, environment variables, build command, and deployment target before publishing.

## Demo and honesty requirements

For the hackathon demo:
- Show the user problem and the core flow.
- Show where Flagsmith controls the experience.
- Show the event/experiment configuration and results if available.
- Label seed data and simulated traffic clearly.
- Do not invent impact numbers, user counts, or experiment outcomes.

## Project documentation

- [`AGENTS.md`](AGENTS.md): instructions for coding agents.
- [`docs/SCHEMA.md`](docs/SCHEMA.md): proposed data structures and constraints.
- [`docs/STYLE.md`](docs/STYLE.md): UI, accessibility, and content rules.
- [`skills/deploy/SKILL.md`](skills/deploy/SKILL.md): safe deployment workflow.
