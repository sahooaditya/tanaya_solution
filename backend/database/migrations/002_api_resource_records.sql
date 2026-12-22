CREATE TABLE api_resource_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  resource text NOT NULL CHECK (resource IN (
    'organizations', 'invitations', 'teams', 'projects',
    'milestones', 'tasks', 'comments', 'activity'
  )),
  payload jsonb NOT NULL CHECK (jsonb_typeof(payload) = 'object'),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX api_resource_records_resource_idx ON api_resource_records(resource, created_at, id);
