ALTER TABLE invitations
  ADD COLUMN email_delivery_status text NOT NULL DEFAULT 'pending'
    CHECK (email_delivery_status IN ('pending', 'sending', 'sent', 'failed', 'unknown')),
  ADD COLUMN email_provider_id text,
  ADD COLUMN email_sent_at timestamptz;
