
-- Create a function to get a specific user by ID (for admins only)
CREATE OR REPLACE FUNCTION public.get_user_by_id(user_id uuid)
RETURNS TABLE (
  id uuid,
  email text,
  created_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Check if the current user has admin role
  IF EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = auth.uid() AND p.role = 'admin'
  ) THEN
    RETURN QUERY
    SELECT au.id, au.email::text, au.created_at
    FROM auth.users au
    WHERE au.id = user_id;
  ELSE
    RAISE EXCEPTION 'Permission denied: Only administrators can view user details';
  END IF;
END;
$$;
