INSERT INTO organizations (id, name, created_at)
SELECT id, payload->>'name', created_at
FROM api_resource_records
WHERE resource = 'organizations'
ON CONFLICT (id) DO NOTHING;
