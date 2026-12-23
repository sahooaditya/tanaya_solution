# Assessment 11 – CI/CD pipeline

GitHub Actions runs [WorkSphere CI](../.github/workflows/ci.yml) for pull requests targeting `main`, pushes to `main` and manual runs.

## Continuous integration

| Job | Checks |
| --- | --- |
| Frontend checks | Install locked dependencies, lint, typecheck, Jest and Next.js build |
| Backend checks | Typecheck, Jest, PostgreSQL model and persistence tests using PGlite, migration checksum tests and TypeScript build |
| Python checks | Pytest for processing and analytics in separate jobs |
| Container builds | Validate Compose and build frontend, backend and analytics images |

No production database is used by the automated tests. A failed job appears in the GitHub Actions run with its step output.

## Continuous deployment

The connected Vercel and Render projects handle deployment from `main`. Configure the following in their dashboards after the first successful GitHub Actions run.

1. In Render, open the backend service, then **Settings → Auto-Deploy** and select **After CI Checks Pass**. Keep the existing backend build and start commands. The start command runs migrations before starting the API.
2. In Vercel, open the frontend project’s **Deployment Checks** settings. Add the GitHub Actions checks for the jobs above. This holds production promotion until the selected checks pass. Confirm the project is connected to the same GitHub repository and uses `main` for production.
3. Push or merge a change to `main`. Check the GitHub Actions run, then the Render and Vercel deployment pages for the same commit.

The dashboard settings are external to this repository and must be enabled by the project owner. Without them, the providers may deploy before CI finishes. Do not add a second deploy trigger to the workflow while using the Git integrations.

## Run and verify

1. Push the workflow to GitHub.
2. Open **GitHub → Actions → WorkSphere CI** and select the run.
3. Confirm every job is green. For a manual run, select **Run workflow**.
4. Open the provider deployment pages and compare commit IDs. Verify the frontend loads and the backend `/health` endpoint returns an OK response.

For a failed run, open the failed job and step, fix the issue locally and push a new commit. Use a preview or local environment to test changes before merging.

## Evidence status

The workflow is included in the repository. A GitHub Actions run and provider deployment checks need to be confirmed after pushing.

See [local verification results](phase-11-local-results.md) for checks run on the development machine.

## Provider references

- [Render auto-deploy settings](https://render.com/docs/deploys#configuring-auto-deploys)
- [Vercel Deployment Checks](https://vercel.com/docs/deployment-checks)
