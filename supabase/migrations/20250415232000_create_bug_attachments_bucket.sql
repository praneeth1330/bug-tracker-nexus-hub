
-- Create bug_attachments storage bucket if it doesn't exist
INSERT INTO storage.buckets (id, name, public)
SELECT 'bug_attachments', 'Bug Attachments', true
WHERE NOT EXISTS (SELECT 1 FROM storage.buckets WHERE id = 'bug_attachments');

-- Instead of using storage.policies which doesn't exist, we'll set the bucket as public
-- and rely on Row Level Security (RLS) at the database level for security

