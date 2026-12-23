# WorkSphere

For the full local Docker setup, see [Assessment 09 – Docker and environments](docs/phase-09.md).

WorkSphere is a project management and workflow automation platform. This repository contains a Next.js dashboard, an Express API and a PostgreSQL data model.

## Frontend

From the repository root

~~~sh
npm ci
npm run dev
~~~

Open http://localhost:3000. The dashboard opens in the project manager preview. Use the sidebar role switcher to explore other views.

~~~sh
npm test
npm run typecheck
npm run lint
npm run build
~~~

React is pinned to 18.2.0 and Next.js uses the requested `^14.2.4` range. The frontend uses Jest and React Testing Library.

## Backend

In a second terminal

~~~sh
cd backend
npm ci
npm run dev
~~~

The API listens on http://localhost:4000 by default. See [Backend README](backend/README.md) for endpoints and example requests.

## Database

Set `DATABASE_URL` to your local PostgreSQL connection string in the backend terminal, then run

~~~sh
npm run db:migrate
npm run db:seed
npm run test:db
~~~

See [Assessment 03](docs/phase-03.md) for the data model and setup details.

## Assessment status

- [Assessment 12](docs/phase-12.md) covers the testing strategy, coverage and browser tests.
- [Assessment 11](docs/phase-11.md) covers the GitHub Actions pipeline and deployment checks.
- [Assessment 10](docs/phase-10.md) covers Git collaboration, contribution templates and a local merge exercise.
- [Assessment 01](docs/phase-01.md) covers the responsive dashboard and its tests.
- [Assessment 02](backend/README.md) covers the local Express API and its tests.
- [Assessment 03](docs/phase-03.md) covers SQL migrations, seed data and database tests.

The dashboard currently uses synthetic data and the API uses in-memory repositories. The PostgreSQL model is available for migration and testing, but the three layers are not yet connected. Preview changes do not persist.
