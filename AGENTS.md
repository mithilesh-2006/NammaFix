# AGENTS.md — NammaFix

## Purpose
NammaFix is a community-powered civic issue reporting and resolution-tracking MVP. Residents can report local issues, discover nearby reports, confirm that an issue exists, and follow its status.

This repository is being built for a short hackathon. Prefer a small, demonstrable, reliable implementation over broad or unfinished features.

## Source-of-truth order
When information conflicts, follow this order:
1. The user's latest explicit instruction in the current task.
2. Verified implementation in the repository (code, migrations, tests, package scripts).
3. `docs/SCHEMA.md` for the intended data model, unless an actual migration/code change supersedes it.
4. `docs/STYLE.md` for UI and content conventions.
5. `README.md` for project overview and setup.
6. This file for workflow and general engineering rules.

Do not treat assumptions, TODOs, examples, or proposed designs as implemented facts.

## Current project assumptions
These are planning assumptions, not verified repository facts:
- Frontend: React + Vite.
- Language: TypeScript is preferred.
- Styling: Tailwind CSS is proposed.
- Database/auth/storage: Supabase is proposed.
- Map: Leaflet with OpenStreetMap tiles is proposed.
- Feature flags and experimentation: Flagsmith.
- Hosting: Vercel is proposed.

Before using any tool, SDK, command, table, environment variable, or API, inspect the repository and verify it exists. If the actual project differs, adapt and update the documentation rather than forcing the assumption.

## Main product goals
1. A resident can submit a civic issue with a category, description, and location.
2. Residents can view a community issue feed.
3. Residents can confirm an existing issue instead of creating a duplicate.
4. Issue status and updates are visible.
5. Flagsmith controls a meaningful experiment comparing:
   - Variant A: standard reporting flow.
   - Variant B: community-first flow that shows nearby issues and supports confirming an existing issue.
6. The experiment tracks events that are actually emitted by the application.

## Non-goals for the initial MVP
Do not add these unless the user or project owner explicitly requests them:
- Automated submission to government portals.
- Claims that an authority has received or acted on a report without verified integration.
- AI-based image recognition or automatic severity decisions.
- Public display of a resident's personal contact details.
- Payments, chat, or complex social networking.
- Guaranteed route safety or accessibility claims.
- A production-grade moderation or emergency-response service.

## Required working method
For every task:
1. Inspect relevant files before editing.
2. Identify the intended behavior and acceptance criteria.
3. Check whether the needed package, API, schema, or environment variable is already present.
4. Make the smallest coherent change.
5. Add or update tests where practical.
6. Run available checks (for example, lint, typecheck, tests, build). Use only commands confirmed by `package.json`.
7. Report what changed, what checks ran, their actual outcomes, and any remaining limitation.

Do not claim a command passed unless it was executed and succeeded.

## Hallucination-reduction rules
- Never invent repository files, package scripts, database columns, API endpoints, SDK methods, environment variable names, or service capabilities.
- Inspect `package.json`, lockfiles, source code, migrations, and official project documentation when needed.
- If a fact cannot be verified, state: `Not verified in the repository.` Then either investigate or ask one focused question.
- Distinguish `Implemented`, `Planned`, `Assumption`, and `Open question`.
- Do not silently convert a proposal into a fact.
- Prefer exact file paths and identifiers copied from inspected source.
- When external documentation is used, link to the specific official documentation page in the relevant docs or final explanation.
- Do not fabricate test data as real community reports. Mark seed/demo records clearly.
- Do not fabricate experiment results, sample sizes, conversion rates, or statistical conclusions.

## Safety, privacy, and security
- Never commit secrets, service-role keys, access tokens, private credentials, or `.env` files.
- Use public/client-safe keys only in frontend code, according to the provider's documented security model.
- Enforce authorization and validation on the server/database; do not rely on hiding UI controls.
- Do not expose personal phone numbers, email addresses, or precise home addresses publicly.
- Ask for location permission only when needed. Allow manual location entry where feasible.
- Treat uploaded images and user-generated content as untrusted.
- Validate file type and size; use safe rendering and avoid injecting HTML.
- Use parameterized queries or the official SDK's safe query methods.
- Do not claim reports are anonymous unless the implementation and data collection practices support that claim.
- Do not use a community confirmation count as proof that an issue is officially verified or resolved.

## Data and issue-status rules
- Keep status values consistent with `docs/SCHEMA.md` and actual migrations.
- A resident confirmation means “I can confirm this issue exists,” not “the authority confirmed it.”
- A resolution should be marked verified only when the product has a defined verification action and supporting evidence.
- Keep issue creation time, last update time, and status changes distinct.
- Avoid duplicate confirmation by the same authenticated user if the schema supports identity.
- If authentication is not implemented, document the limitation and prevent the UI from implying strong identity guarantees.

## Flagsmith and experimentation rules
- Verify the installed Flagsmith SDK and the current official docs before using SDK methods.
- Use the exact flag/experiment identifiers configured in the Flagsmith project; do not invent them.
- Keep both variants usable and accessible.
- Emit metric events only when the corresponding user action occurs.
- Do not send sensitive personal data to analytics.
- Use a consistent event naming convention and document the event payload.
- Simulated traffic must be clearly labelled as simulated. Never present it as real user behavior.
- Do not declare a winner unless the experiment dashboard/data supports the conclusion.
- Human approval is required before changing production rollout settings.

## Git and delivery
- Make focused commits with descriptive messages if asked to commit.
- Do not force-push, delete branches, or rewrite history without explicit approval.
- Do not deploy to production or change live flags without explicit approval.
- Never report a deployment as successful until the hosting provider confirms it.
