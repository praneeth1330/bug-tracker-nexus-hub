
-- Create bug_attachments storage bucket if it doesn't exist
INSERT INTO storage.buckets (id, name, public)
SELECT 'bug_attachments', 'Bug Attachments', true
WHERE NOT EXISTS (SELECT 1 FROM storage.buckets WHERE id = 'bug_attachments');

-- Set up policies for the bucket to allow authenticated users to interact with it

-- Policy for uploading - any authenticated user can upload
CREATE POLICY IF NOT EXISTS "Authenticated users can upload bug attachments"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'bug_attachments');

-- Policy for viewing - any authenticated user can view
CREATE POLICY IF NOT EXISTS "Authenticated users can view bug attachments" 
ON storage.objects FOR SELECT
TO authenticated
USING (bucket_id = 'bug_attachments');

-- Policy for updating - only uploader, admin, or lead can update
CREATE POLICY IF NOT EXISTS "Uploader, admin, or lead can update bug attachments"
ON storage.objects FOR UPDATE
TO authenticated
USING (
  bucket_id = 'bug_attachments' AND (
    -- Check if user is the uploader
    (storage.foldername(name))[1] = auth.uid()::text
    OR
    -- Check if user has admin or lead role
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND (role = 'admin' OR role = 'lead')
    )
  )
);

-- Policy for deletion - only uploader, admin, or lead can delete
CREATE POLICY IF NOT EXISTS "Uploader, admin, or lead can delete bug attachments"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'bug_attachments' AND (
    -- Check if user is the uploader
    (storage.foldername(name))[1] = auth.uid()::text
    OR
    -- Check if user has admin or lead role
    EXISTS (
      SELECT 1 FROM profiles
      WHERE id = auth.uid() AND (role = 'admin' OR role = 'lead')
    )
  )
);
