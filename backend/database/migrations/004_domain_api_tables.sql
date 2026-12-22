-- The existing API does not supply an author or actor for these records.
ALTER TABLE comments ALTER COLUMN author_id DROP NOT NULL;
ALTER TABLE audit_events ALTER COLUMN organization_id DROP NOT NULL;
ALTER TABLE invitations ALTER COLUMN role SET DEFAULT 'member';
ALTER TABLE invitations ALTER COLUMN expires_at SET DEFAULT (now() + interval '7 days');

-- Preserve IDs and references from the previous API storage.
INSERT INTO teams (id, organization_id, name)
SELECT id, (payload->>'organizationId')::uuid, payload->>'name'
FROM api_resource_records WHERE resource = 'teams'
ON CONFLICT (id) DO NOTHING;

INSERT INTO projects (id, organization_id, name, created_at, updated_at)
SELECT id, (payload->>'organizationId')::uuid, payload->>'name', created_at, created_at
FROM api_resource_records WHERE resource = 'projects'
ON CONFLICT (id) DO NOTHING;

INSERT INTO milestones (id, organization_id, project_id, name, due_date)
SELECT r.id, p.organization_id, p.id, r.payload->>'name', (r.payload->>'dueDate')::date
FROM api_resource_records r JOIN projects p ON p.id = (r.payload->>'projectId')::uuid
WHERE r.resource = 'milestones'
ON CONFLICT (id) DO NOTHING;

INSERT INTO tasks (id, organization_id, project_id, title, status, created_at, updated_at)
SELECT r.id, p.organization_id, p.id, r.payload->>'title', COALESCE(r.payload->>'status', 'todo'), r.created_at, r.created_at
FROM api_resource_records r JOIN projects p ON p.id = (r.payload->>'projectId')::uuid
WHERE r.resource = 'tasks'
ON CONFLICT (id) DO NOTHING;

INSERT INTO comments (id, organization_id, task_id, body, created_at)
SELECT r.id, t.organization_id, t.id, r.payload->>'body', r.created_at
FROM api_resource_records r JOIN tasks t ON t.id = (r.payload->>'taskId')::uuid
WHERE r.resource = 'comments'
ON CONFLICT (id) DO NOTHING;

INSERT INTO invitations (id, organization_id, email, created_at)
SELECT id, (payload->>'organizationId')::uuid, lower(trim(payload->>'email')), created_at
FROM api_resource_records WHERE resource = 'invitations'
ON CONFLICT (id) DO NOTHING;

INSERT INTO audit_events (id, entity_type, entity_id, action, occurred_at)
SELECT id, payload->>'resource', (payload->>'resourceId')::uuid, payload->>'message',
       COALESCE((payload->>'occurredAt')::timestamptz, created_at)
FROM api_resource_records WHERE resource = 'activity'
ON CONFLICT (id) DO NOTHING;
