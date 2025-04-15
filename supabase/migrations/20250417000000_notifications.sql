
-- Create a table for user notifications
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('bug_assigned', 'bug_updated', 'bug_comment', 'bug_resolved', 'system')),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  read BOOLEAN NOT NULL DEFAULT false,
  bug_id TEXT REFERENCES public.bugs(id) ON DELETE CASCADE,
  data JSONB DEFAULT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add index for faster querying by user_id
CREATE INDEX IF NOT EXISTS notifications_user_id_idx ON public.notifications(user_id);

-- Add Row Level Security (RLS)
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Create policy that allows users to view only their own notifications
CREATE POLICY "Users can view their own notifications" 
  ON public.notifications 
  FOR SELECT 
  USING (auth.uid() = user_id);

-- Create policy that allows users to update only their own notifications
CREATE POLICY "Users can update their own notifications" 
  ON public.notifications 
  FOR UPDATE 
  USING (auth.uid() = user_id);

-- Enable realtime subscriptions for the notifications table
ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
ALTER TABLE public.notifications REPLICA IDENTITY FULL;

-- Create a function to create notifications for bug related events
CREATE OR REPLACE FUNCTION public.create_bug_notification()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
DECLARE
  v_bug_title TEXT;
  v_assignee_id UUID;
  v_reporter_id UUID;
  v_old_assignee_id UUID;
  v_new_assignee_id UUID;
  v_old_status TEXT;
  v_new_status TEXT;
BEGIN
  -- Get the bug title
  SELECT title, reporter_id, assignee_id 
  INTO v_bug_title, v_reporter_id, v_assignee_id
  FROM public.bugs WHERE id = NEW.bug_id;

  -- Different notification types
  IF NEW.activity_type = 'assignee_change' THEN
    v_old_assignee_id = (NEW.activity_data->>'old_assignee_id')::UUID;
    v_new_assignee_id = (NEW.activity_data->>'new_assignee_id')::UUID;
    
    -- Notify new assignee if there is one
    IF v_new_assignee_id IS NOT NULL THEN
      INSERT INTO public.notifications(
        user_id, type, title, message, bug_id, data
      ) VALUES (
        v_new_assignee_id,
        'bug_assigned',
        'Bug Assigned to You',
        format('You have been assigned the bug: %s', v_bug_title),
        NEW.bug_id,
        jsonb_build_object('bug_title', v_bug_title)
      );
    END IF;

    -- Notify reporter about assignee change
    IF v_reporter_id IS NOT NULL AND v_reporter_id != v_new_assignee_id THEN
      INSERT INTO public.notifications(
        user_id, type, title, message, bug_id, data
      ) VALUES (
        v_reporter_id,
        'bug_updated',
        'Bug Assignment Changed',
        format('The assignment for bug %s has changed', v_bug_title),
        NEW.bug_id,
        jsonb_build_object('bug_title', v_bug_title)
      );
    END IF;

  ELSIF NEW.activity_type = 'status_change' THEN
    v_old_status = NEW.activity_data->>'old_status';
    v_new_status = NEW.activity_data->>'new_status';
    
    -- Notify reporter about status change
    IF v_reporter_id IS NOT NULL THEN
      INSERT INTO public.notifications(
        user_id, type, title, message, bug_id, data
      ) VALUES (
        v_reporter_id,
        CASE WHEN v_new_status = 'resolved' THEN 'bug_resolved' ELSE 'bug_updated' END,
        CASE WHEN v_new_status = 'resolved' THEN 'Bug Resolved' ELSE 'Bug Status Changed' END,
        format('Status for bug %s changed from %s to %s', v_bug_title, v_old_status, v_new_status),
        NEW.bug_id,
        jsonb_build_object('bug_title', v_bug_title, 'old_status', v_old_status, 'new_status', v_new_status)
      );
    END IF;
    
    -- Notify assignee about status change if they exist and are not the reporter
    IF v_assignee_id IS NOT NULL AND v_assignee_id != v_reporter_id THEN
      INSERT INTO public.notifications(
        user_id, type, title, message, bug_id, data
      ) VALUES (
        v_assignee_id,
        CASE WHEN v_new_status = 'resolved' THEN 'bug_resolved' ELSE 'bug_updated' END,
        CASE WHEN v_new_status = 'resolved' THEN 'Bug Resolved' ELSE 'Bug Status Changed' END,
        format('Status for bug %s changed from %s to %s', v_bug_title, v_old_status, v_new_status),
        NEW.bug_id,
        jsonb_build_object('bug_title', v_bug_title, 'old_status', v_old_status, 'new_status', v_new_status)
      );
    END IF;

  ELSIF NEW.activity_type = 'comment_added' THEN
    -- Notify reporter about new comment if they aren't the commenter
    IF v_reporter_id IS NOT NULL AND v_reporter_id != NEW.user_id THEN
      INSERT INTO public.notifications(
        user_id, type, title, message, bug_id, data
      ) VALUES (
        v_reporter_id,
        'bug_comment',
        'New Comment on Your Bug',
        format('Someone commented on bug: %s', v_bug_title),
        NEW.bug_id,
        jsonb_build_object('bug_title', v_bug_title, 'comment_id', NEW.activity_data->>'comment_id')
      );
    END IF;
    
    -- Notify assignee about new comment if they exist and aren't the commenter or reporter
    IF v_assignee_id IS NOT NULL AND v_assignee_id != NEW.user_id AND v_assignee_id != v_reporter_id THEN
      INSERT INTO public.notifications(
        user_id, type, title, message, bug_id, data
      ) VALUES (
        v_assignee_id,
        'bug_comment',
        'New Comment on Assigned Bug',
        format('Someone commented on bug: %s', v_bug_title),
        NEW.bug_id,
        jsonb_build_object('bug_title', v_bug_title, 'comment_id', NEW.activity_data->>'comment_id')
      );
    END IF;
  END IF;

  RETURN NEW;
END;
$function$;

-- Create a trigger to create notifications when bug activities are added
CREATE TRIGGER create_notification_on_bug_activity
  AFTER INSERT ON public.bug_activities
  FOR EACH ROW
  EXECUTE FUNCTION public.create_bug_notification();
