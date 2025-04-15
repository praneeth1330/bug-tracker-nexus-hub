
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { format, formatDistanceToNow } from 'date-fns';
import { useSettings } from '@/context/SettingsContext';

export type Notification = {
  id: string;
  user_id: string;
  type: 'bug_assigned' | 'bug_updated' | 'bug_comment' | 'bug_resolved' | 'system';
  title: string;
  message: string;
  read: boolean;
  bug_id: string | null;
  created_at: string;
  data: any;
}

export const useNotifications = () => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const { settings } = useSettings();

  // Filter notifications based on user settings
  const shouldShowNotification = (type: string) => {
    if (!settings) return true;
    
    switch (type) {
      case 'bug_assigned':
        return settings.bug_assigned;
      case 'bug_updated':
        return settings.bug_updated;
      case 'bug_comment':
        return settings.bug_comments;
      case 'bug_resolved':
        return settings.bug_resolved;
      default:
        return true;
    }
  };

  // Fetch notifications
  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) return;
      
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(20);
      
      if (error) throw error;
      
      // Filter based on settings
      const filteredNotifications = data.filter(notification => 
        shouldShowNotification(notification.type)
      );
      
      setNotifications(filteredNotifications);
      setUnreadCount(filteredNotifications.filter(n => !n.read).length);
    } catch (error) {
      console.error('Error fetching notifications:', error);
      toast({
        variant: "destructive",
        title: "Failed to load notifications",
        description: "Please try again later"
      });
    } finally {
      setLoading(false);
    }
  };

  // Mark notification as read
  const markAsRead = async (id: string) => {
    try {
      const { error } = await supabase
        .from('notifications')
        .update({ read: true })
        .eq('id', id);
      
      if (error) throw error;
      
      setNotifications(prev => 
        prev.map(n => n.id === id ? { ...n, read: true } : n)
      );
      
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  };

  // Mark all as read
  const markAllAsRead = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      
      const { error } = await supabase
        .from('notifications')
        .update({ read: true })
        .eq('user_id', user.id)
        .eq('read', false);
      
      if (error) throw error;
      
      setNotifications(prev => 
        prev.map(n => ({ ...n, read: true }))
      );
      
      setUnreadCount(0);
      
      toast({
        title: "All notifications marked as read",
      });
    } catch (error) {
      console.error('Error marking all notifications as read:', error);
    }
  };

  // Format relative time
  const formatTime = (timestamp: string) => {
    try {
      const date = new Date(timestamp);
      return formatDistanceToNow(date, { addSuffix: true });
    } catch (error) {
      return 'Unknown time';
    }
  };

  // Set up real-time subscription
  useEffect(() => {
    fetchNotifications();
    
    // Subscribe to notifications
    const channel = supabase
      .channel('notifications-changes')
      .on('postgres_changes', 
        { event: 'INSERT', schema: 'public', table: 'notifications' },
        (payload) => {
          const newNotification = payload.new as Notification;
          
          // Check if this notification is for the current user
          if (shouldShowNotification(newNotification.type)) {
            setNotifications(prev => [newNotification, ...prev]);
            setUnreadCount(prev => prev + 1);
            
            // Show toast notification if enabled
            if (settings.push_notifications) {
              toast({
                title: newNotification.title,
                description: newNotification.message,
                duration: 5000,
              });
            }
          }
        }
      )
      .subscribe();
    
    return () => {
      supabase.removeChannel(channel);
    };
  }, [settings]); // Re-subscribe when settings change

  return {
    notifications,
    loading,
    unreadCount,
    markAsRead,
    markAllAsRead,
    formatTime,
    fetchNotifications
  };
};
