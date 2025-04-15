
import { formatDistanceToNow } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { 
  CheckCircle, 
  AlertTriangle, 
  Clock, 
  UserPlus, 
  MessageSquare,
  Bug,
  Link as LinkIcon
} from "lucide-react";
import { Link } from "react-router-dom";

type Activity = {
  id: string;
  bug_id: string;
  user_id: string;
  activity_type: string;
  activity_data: any;
  created_at: string;
  user_name: string;
  user_avatar: string | null;
  user_role: string;
};

interface ActivityLogProps {
  activities: Activity[];
  loading?: boolean;
  emptyMessage?: string;
  showBugReference?: boolean;
}

export function ActivityLog({ 
  activities, 
  loading = false, 
  emptyMessage = "No activity recorded",
  showBugReference = false
}: ActivityLogProps) {
  
  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'status_change':
        return <CheckCircle className="h-4 w-4 text-blue-500" />;
      case 'priority_change':
        return <AlertTriangle className="h-4 w-4 text-amber-500" />;
      case 'assignee_change':
        return <UserPlus className="h-4 w-4 text-purple-500" />;
      case 'comment_added':
        return <MessageSquare className="h-4 w-4 text-green-500" />;
      case 'bug_created':
        return <Bug className="h-4 w-4 text-red-500" />;
      default:
        return <Clock className="h-4 w-4 text-gray-500" />;
    }
  };
  
  const getActivityMessage = (activity: Activity) => {
    const { activity_type, activity_data } = activity;
    
    switch (activity_type) {
      case 'status_change':
        return `Changed status from "${activity_data.old_status}" to "${activity_data.new_status}"`;
      case 'priority_change':
        return `Updated priority from "${activity_data.old_priority}" to "${activity_data.new_priority}"`;
      case 'assignee_change':
        // Enhanced assignee change message with assignee information
        if (!activity_data.old_assignee_id && activity_data.new_assignee_id) {
          if (activity_data.new_assignee_name) {
            return `Assigned the bug to ${activity_data.new_assignee_name}`;
          }
          return `Assigned the bug to a user`;
        } else if (activity_data.old_assignee_id && !activity_data.new_assignee_id) {
          return `Unassigned the bug`;
        } else {
          if (activity_data.old_assignee_name && activity_data.new_assignee_name) {
            return `Reassigned the bug from ${activity_data.old_assignee_name} to ${activity_data.new_assignee_name}`;
          }
          return `Reassigned the bug`;
        }
      case 'comment_added':
        // Enhanced comment added message with comment preview
        if (activity_data.comment_content) {
          // Truncate long comments for preview
          const content = activity_data.comment_content;
          const truncated = content.length > 60 ? `${content.substring(0, 60)}...` : content;
          return `Added a comment: "${truncated}"`;
        }
        return `Added a comment`;
      case 'bug_created':
        return `Created bug "${activity_data.title}"`;
      default:
        return `Updated the bug`;
    }
  };

  if (loading) {
    return (
      <div className="space-y-4 py-2">
        {[1, 2, 3].map((i) => (
          <div key={i} className="flex items-center gap-3 animate-pulse">
            <div className="w-8 h-8 rounded-full bg-muted"></div>
            <div className="space-y-2 flex-1">
              <div className="h-4 bg-muted rounded w-3/4"></div>
              <div className="h-3 bg-muted rounded w-1/2"></div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (!activities || activities.length === 0) {
    return (
      <div className="text-center py-6 text-muted-foreground">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className="space-y-4 py-2">
      {activities.map((activity) => (
        <div key={activity.id} className="flex gap-3">
          <Avatar className="h-8 w-8">
            {activity.user_avatar ? (
              <AvatarImage src={activity.user_avatar} alt={activity.user_name || "User"} />
            ) : (
              <AvatarFallback>
                {activity.user_name ? activity.user_name.charAt(0).toUpperCase() : 'U'}
              </AvatarFallback>
            )}
          </Avatar>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="font-medium text-sm">{activity.user_name}</span>
              <Badge variant="outline" className="text-xs font-normal">
                {activity.user_role}
              </Badge>
              <time className="text-xs text-muted-foreground">
                {formatDistanceToNow(new Date(activity.created_at), { addSuffix: true })}
              </time>
            </div>
            <div className="flex items-center gap-1 text-sm">
              {getActivityIcon(activity.activity_type)}
              <span>{getActivityMessage(activity)}</span>
            </div>
            
            {/* Show bug reference for user activity page */}
            {showBugReference && (
              <div className="mt-1">
                <Link 
                  to={`/bugs/${activity.bug_id}`}
                  className="text-xs text-primary flex items-center gap-1 hover:underline"
                >
                  <LinkIcon className="h-3 w-3" />
                  <span>Bug {activity.bug_id}</span>
                </Link>
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
