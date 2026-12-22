# Assignment 08 - Third-party integrations

WorkSphere uses Resend for invitation email delivery.

Create an invitation in API Workspace and select **Send email**. The backend records the provider acceptance status in PostgreSQL. Provider acceptance does not guarantee inbox delivery.

Open http://localhost:3000/integrations to see whether the email provider is configured. Setup details are in `backend/README.md`.

## API

| Method | Path |
| --- | --- |
| GET | /api/v1/integrations |
| POST | /api/v1/invitations/:id/send |

## Verify

```powershell
npm --prefix backend test
npm --prefix backend run typecheck
npm run typecheck
```

Automated tests use a mock provider. Actual delivery requires configured Resend settings.
