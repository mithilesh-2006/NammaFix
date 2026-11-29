# Skill: Deploy NammaFix

## Purpose
Deploy the NammaFix application to its configured hosting provider only after verifying the repository, build, environment, and target. This workflow is a checklist, not permission to publish automatically.

## Preconditions
- The user explicitly requested a deployment or approved the deployment.
- The repository's hosting provider and project are identified.
- The current branch and commit are known.
- Required environment variables are identified from source/configuration.
- No secrets are committed.
- Database migrations, if any, have been reviewed and are compatible with the target environment.

If any precondition is missing, stop and ask or report the blocker.

## Workflow

### 1. Inspect the project
- Read `README.md`, `AGENTS.md`, `package.json`, lockfile, and deployment configuration.
- Identify the actual package manager.
- Identify the actual build and test scripts.
- Check for uncommitted changes with the repository's available Git tooling.
- Do not assume Vercel or any other provider is configured merely because it is mentioned in project planning.

### 2. Validate locally
Run only scripts that exist in `package.json`.
Typical checks may include:
- lint
- typecheck
- tests
- production build

Record the exact commands and outcomes. If a check is missing, say `Not configured`; do not claim it passed.

### 3. Verify configuration
- Confirm required environment variable names from the code and hosting configuration.
- Confirm values are set in the correct deployment environment.
- Never print secrets in logs or chat.
- Confirm client-exposed variables contain only values intended to be public.
- Verify the Flagsmith environment/identity configuration is appropriate for the target.

### 4. Review data and migrations
- Inspect migrations and database changes.
- Do not apply destructive or irreversible changes without explicit approval.
- Confirm Row Level Security and authorization rules where Supabase is used.
- Do not use production data for a demo unless authorized and privacy-safe.

### 5. Deploy
- Use the provider's official deployment flow or configured integration.
- Confirm the target project, environment, and branch before triggering deployment.
- Do not change production feature-flag rollout percentages without explicit approval.
- If a deployment preview is available, prefer preview first.

### 6. Verify after deployment
- Open the provider-confirmed deployment URL.
- Check the main page, report flow, issue feed, and relevant flag variants.
- Check browser/server logs for errors where access is available.
- Confirm analytics events are emitted only for actual actions.
- Do not claim the app is healthy if verification was not performed.

## Rollback
If a deployment causes a confirmed issue:
1. Stop further rollout.
2. Inform the user of the observed issue.
3. Use the hosting provider's documented rollback procedure if authorized.
4. Do not alter database data or production flags without approval.
5. Verify the rollback result.

## Final report format
Report:
- Deployment target and environment.
- Commit/branch deployed.
- Provider-confirmed deployment URL.
- Checks run and results.
- Verification performed.
- Known issues or unverified items.

Never fabricate a URL, deployment ID, successful build, or provider confirmation.
