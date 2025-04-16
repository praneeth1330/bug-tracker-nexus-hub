
-- Add login_count field to user_settings table
ALTER TABLE public.user_settings 
ADD COLUMN login_count INTEGER NOT NULL DEFAULT 0;
