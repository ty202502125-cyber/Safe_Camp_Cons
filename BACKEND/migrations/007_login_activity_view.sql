-- A ready-made "who logged in" screen: audit rows joined with user names.
CREATE INDEX IF NOT EXISTS portal_audit_logs_created_idx
  ON portal_audit_logs (created_at DESC);

CREATE OR REPLACE VIEW login_activity AS
SELECT
  l.id,
  l.created_at,
  l.action,
  l.actor_id,
  COALESCE(NULLIF(trim(u.first || ' ' || u.last), ''), 'Unknown user') AS full_name,
  u.email,
  COALESCE(l.actor_role, u.role) AS role,
  l.ip,
  l.user_agent
FROM portal_audit_logs l
LEFT JOIN portal_users u ON u.id = l.actor_id;
