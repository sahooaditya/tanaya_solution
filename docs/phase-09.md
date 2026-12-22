# Assessment 09 – Docker and environments

The local Compose environment runs Next.js, the Express API, FastAPI analytics and PostgreSQL. A one-time migration service runs before the API. PostgreSQL data and generated processing reports use named volumes.

## Start on Windows

Open Docker Desktop and wait for its engine to start. From the repository root in PowerShell:

~~~powershell
Copy-Item .env.compose.example .env.compose
docker compose --env-file .env.compose config --quiet
docker compose --env-file .env.compose up --build -d
docker compose --env-file .env.compose ps -a
~~~

The migrate container should exit successfully. The other services should be running. Initial image downloads and builds can take several minutes.

| Service | Local address |
| --- | --- |
| Frontend | http://localhost:3000 |
| API health | http://localhost:4000/health |
| Analytics health | http://localhost:8000/health |
| Analytics documentation | http://localhost:8000/docs |
| PostgreSQL | localhost:5433 |

For pgAdmin, use host localhost, port 5433, database worksphere, user worksphere and the password from .env.compose. These are the Compose database settings. Your existing local PostgreSQL database is separate.

## Environment settings

Edit .env.compose to change host ports or the local database password before first startup. Use a URL-safe password because it is included in the connection URL. An existing PostgreSQL volume retains its original password when the environment file changes.

The API and analytics use Compose service names to reach each other. The frontend API rewrite is built with the backend service address, so rebuild the frontend if that address changes. Optional invitation email values can be supplied in .env.compose.

## Optional demo data

To load the repository's synthetic demo records after migrations:

~~~powershell
docker compose --env-file .env.compose --profile demo run --rm seed
~~~

## Logs and shutdown

~~~powershell
docker compose --env-file .env.compose logs -f backend analytics frontend
docker compose --env-file .env.compose down
~~~

The down command retains named volumes. Start again with the up command to reuse the database.

If a host port is already in use, change the corresponding port in .env.compose and run up again. If Docker cannot connect to its engine, start Docker Desktop and retry.

## Verification

Check service status with the ps command above, open the frontend and visit the two health endpoints. Create an organization in the frontend and confirm its row in the Compose database using pgAdmin. Check persistence by stopping and starting the stack and viewing the record again.
