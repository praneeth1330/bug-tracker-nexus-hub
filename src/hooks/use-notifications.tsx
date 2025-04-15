import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useUser } from '@/hooks/use-user';
import { Tables } from '@/integrations/supabase/types';
import { format, formatDistanceToNow } from 'date-fns';

// Define a type for notifications
export type NotificationType = 'bug_assigned' | 'bug_resolved' | 'bug_updated' | 'bug_comment' | 'system';

export interface Notification extends Omit<Tables<'notifications'>, 'type'> {
  type: NotificationType;
}

export const useNotifications = () => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const { user } = useUser();
  
  // Format time for notifications
  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    
    // If it's today, show relative time
    if (date.toDateString() === now.toDateString()) {
      return formatDistanceToNow(date, { addSuffix: true });
    }
    
    // Otherwise show the date
    return format(date, 'MMM d, yyyy');
  };
  
  // Fetch notifications when user is available
  useEffect(() => {
    if (!user) {
      setNotifications([]);
      setUnreadCount(0);
      setLoading(false);
      return;
    }
    
    const fetchNotifications = async () => {
      try {
        setLoading(true);
        
        const { data, error } = await supabase
          .from('notifications')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false });
          
        if (error) {
          console.error('Error fetching notifications:', error);
          return;
        }
        
        // Type cast to ensure notification types match our defined types
        const typedNotifications = data.map(notification => ({
          ...notification,
          type: notification.type as NotificationType
        }));
        
        setNotifications(typedNotifications);
        setUnreadCount(typedNotifications.filter(n => !n.read).length);
      } catch (err) {
        console.error('Error in notifications hook:', err);
      } finally {
        setLoading(false);
      }
    };
    
    fetchNotifications();
    
    // Set up realtime subscription
    const channel = supabase
      .channel('public:notifications')
      .on('postgres_changes', { 
        event: '*', 
        schema: 'public',
        table: 'notifications',
        filter: `user_id=eq.${user.id}`
      }, (payload) => {
        console.log('Notification update:', payload);
        
        if (payload.eventType === 'INSERT') {
          const newNotification = {
            ...payload.new,
            type: payload.new.type as NotificationType
          } as Notification;
          
          setNotifications(current => [newNotification, ...current]);
          setUnreadCount(count => count + 1);
        } else if (payload.eventType === 'UPDATE') {
          setNotifications(current => 
            current.map(notification => 
              notification.id === payload.new.id 
                ? {...notification, ...payload.new, type: payload.new.type as NotificationType}
                : notification
            )
          );
          
          // Recalculate unread count
          setUnreadCount(count => 
            payload.old.read === false && payload.new.read === true
              ? count - 1
              : count
          );
        } else if (payload.eventType === 'DELETE') {
          setNotifications(current => 
            current.filter(notification => notification.id !== payload.old.id)
          );
          
          // Update unread count if needed
          if (!payload.old.read) {
            setUnreadCount(count => Math.max(0, count - 1));
          }
        }
      })
      .subscribe();
      
    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);
  
  // Mark notification as read
  const markAsRead = async (notificationId: string) => {
    try {
      const { error } = await supabase
        .from('notifications')
        .update({ read: true })
        .eq('id', notificationId);
        
      if (error) {
        console.error('Error marking notification as read:', error);
        return false;
      }
      
      return true;
    } catch (err) {
      console.error('Error in markAsRead:', err);
      return false;
    }
  };
  
  // Mark all notifications as read
  const markAllAsRead = async () => {
    try {
      if (!user) return false;
      
      const { error } = await supabase
        .from('notifications')
        .update({ read: true })
        .eq('user_id', user.id)
        .eq('read', false);
        
      if (error) {
        console.error('Error marking all notifications as read:', error);
        return false;
      }
      
      setNotifications(current => 
        current.map(notification => ({ ...notification, read: true }))
      );
      setUnreadCount(0);
      
      return true;
    } catch (err) {
      console.error('Error in markAllAsRead:', err);
      return false;
    }
  };
  
  return {
    notifications,
    unreadCount,
    loading,
    markAsRead,
    markAllAsRead,
    formatTime
  };
};
