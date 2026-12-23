# Assessment 12 – Testing strategy

WorkSphere tests cover individual functions and components, API and database integration, and browser journeys. The automated suites use synthetic data. Browser tests start an isolated API and in-memory PostgreSQL instance on ports 4100 and 3100.

## Test layers

| Layer | Tools | Examples |
| --- | --- | --- |
| Unit and component | Jest, React Testing Library | Dashboard filters, form success and errors, deletion confirmation, report pagination and unavailable API |
| API integration | Jest, Supertest | Resource creation, validation, filtering, pagination and activity records |
| Database integration | Node test runner, PGlite | Migrations, relationships, persistence across app instances and job recovery |
| Python | pytest | Processing reports, knowledge indexing and analytics calculations |
| Browser | Playwright, Chromium | Create, edit, reload and delete an organization through the UI, plus mobile navigation |

## Run locally

From the repository root, install the frontend and backend dependencies first.

~~~powershell
npm ci
npm ci --prefix backend
npm run test:coverage
npm --prefix backend run test:coverage
npm --prefix backend run test:db
npm --prefix backend run test:persistence
node --test backend/database/migration-checksum.test.mjs
npx playwright install chromium
npm run test:e2e
~~~

The browser suite starts its own servers. Stop any other process using ports 3100 or 4100 before running it. The test database exists only for that run. To view the last browser report, run `npx playwright show-report`.

For Python, use Python 3.11 or newer and install each service’s test extras.

~~~powershell
Set-Location processing
python -m pip install -e '.[test]'
python -m pytest -q
Set-Location ../analytics
python -m pip install -e '.[test]'
python -m pytest -q
Set-Location ..
~~~

## Coverage and CI

Jest writes LCOV reports under `coverage/` and `backend/coverage/`. The configured global thresholds guard against a drop below the initial measured baseline. Raise thresholds as coverage improves. Coverage measures executed code and does not establish correctness on its own.

[WorkSphere CI](../.github/workflows/ci.yml) runs coverage checks, database tests, Python tests, browser tests and container builds on pull requests and pushes to `main`. Coverage and browser reports are uploaded as workflow artifacts. Open a failed job to inspect its output. Playwright retains a trace on failure in the browser report.

## Acceptance and limitations

For a change, add a test at the lowest layer that exercises the behavior. Add a browser journey for important cross-service changes. Check both success and failure outcomes where practical. Browser automation currently covers Chromium desktop and a mobile viewport. Other browsers and live provider delivery require separate verification.

## Local results

Frontend coverage passed with 29 tests and 44.66% statement coverage. Backend coverage passed with 13 tests and 52.9% statement coverage. Both Chromium browser tests passed. Python and container execution remain to be confirmed on a machine with working Python and Docker or in GitHub Actions.
