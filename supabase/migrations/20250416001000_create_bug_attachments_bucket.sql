
-- Create bug_attachments storage bucket if it doesn't exist
INSERT INTO storage.buckets (id, name, public)
SELECT 'bug_attachments', 'Bug Attachments', true
WHERE NOT EXISTS (SELECT 1 FROM storage.buckets WHERE id = 'bug_attachments');

-- Set up RLS policies for the bucket to allow authenticated users to interact with it
BEGIN;
  -- Policy to allow all authenticated users to insert objects
  INSERT INTO storage.policies (name, definition, bucket_id)
  VALUES (
    'Users can upload bug attachments',
    '(auth.role() = ''authenticated'')',
    'bug_attachments'
  )
  ON CONFLICT DO NOTHING;

  -- Policy to allow all authenticated users to select their own objects
  INSERT INTO storage.policies (name, definition, bucket_id)
  VALUES (
    'Users can view bug attachments',
    '(auth.role() = ''authenticated'')',
    'bug_attachments'
  )
  ON CONFLICT DO NOTHING;
COMMIT;

