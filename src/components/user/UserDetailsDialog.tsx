import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Loader2, User, Bug, CheckCircle, AlertTriangle, Clock } from "lucide-react";
import { format } from 'date-fns';
import { Tables } from '@/integrations/supabase/types';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { ActivityLog } from '@/components/activity/ActivityLog';

type UserDetailsProps = {
  userId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

type UserStats = {
  totalAssigned: number;
  resolved: number;
  inProgress: number;
  highPriority: number;
  averageResolutionTime?: number;
};

type UserFullDetails = {
  id: string;
  email: string;
  created_at: string;
  profile: Tables<'profiles'> | null;
  stats: UserStats;
};

type UserActivity = {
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

export function UserDetailsDialog({ userId, open, onOpenChange }: UserDetailsProps) {
  const [user, setUser] = useState<UserFullDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [activities, setActivities] = useState<UserActivity[]>([]);
  const [activitiesLoading, setActivitiesLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("overview");

  useEffect(() => {
    if (open && userId) {
      fetchUserDetails(userId);
    }
  }, [open, userId]);

  useEffect(() => {
    if (open && userId && activeTab === "activity") {
      fetchUserActivities(userId);
    }
  }, [open, userId, activeTab]);

  const fetchUserDetails = async (id: string) => {
    try {
      setLoading(true);
      
      // Use the get_users function instead, and filter the result client-side
      const { data: allUsers, error: userError } = await supabase.rpc('get_users');
      
      if (userError || !allUsers) {
        console.error('Error fetching users:', userError);
        toast.error('Could not load user details');
        setLoading(false);
        return;
      }
      
      // Find the specific user by ID
      const userDetails = allUsers.find(user => user.id === id);
      
      if (!userDetails) {
        console.error('User not found');
        toast.error('User not found');
        setLoading(false);
        return;
      }

      const { data: profileData } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', id)
        .single();
      
      // Fetch bugs assigned to the user
      const { data: assignedBugs, error: bugsError } = await supabase
        .from('bugs')
        .select('*')
        .eq('assignee_id', id);
      
      if (bugsError) {
        console.error('Error fetching bugs:', bugsError);
      }

      // Calculate statistics
      const stats: UserStats = {
        totalAssigned: assignedBugs?.length || 0,
        resolved: assignedBugs?.filter(bug => bug.status === 'resolved').length || 0,
        inProgress: assignedBugs?.filter(bug => bug.status === 'in_progress').length || 0,
        highPriority: assignedBugs?.filter(bug => bug.priority === 'high').length || 0,
      };

      // Set full user details
      setUser({
        id: userDetails.id,
        email: userDetails.email,
        created_at: userDetails.created_at,
        profile: profileData,
        stats
      });
      
    } catch (error) {
      console.error('Error in user details:', error);
      toast.error('Failed to load user details');
    } finally {
      setLoading(false);
    }
  };

  const fetchUserActivities = async (id: string) => {
    try {
      setActivitiesLoading(true);
      
      // Fetch user activities using the function we created
      const { data: userActivities, error } = await supabase.rpc('get_user_activities', { p_user_id: id });
      
      if (error) {
        console.error('Error fetching user activities:', error);
        toast.error('Could not load user activities');
        return;
      }
      
      setActivities(userActivities || []);
      
    } catch (error) {
      console.error('Error fetching user activities:', error);
      toast.error('Failed to load user activities');
    } finally {
      setActivitiesLoading(false);
    }
  };

  // Get initials for avatar fallback
  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase();
  };

  if (!open) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        {loading ? (
          <div className="flex justify-center items-center p-8">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : user ? (
          <>
            <DialogHeader>
              <div className="flex items-center gap-4">
                <Avatar className="h-16 w-16">
                  <AvatarImage src={user.profile?.avatar || undefined} alt={user.profile?.name || 'User'} />
                  <AvatarFallback>{getInitials(user.profile?.name || 'User')}</AvatarFallback>
                </Avatar>
                <div>
                  <DialogTitle className="text-2xl mb-1">{user.profile?.name || 'User'}</DialogTitle>
                  <DialogDescription className="flex items-center gap-2">
                    <Badge variant={
                      user.profile?.role === 'admin' ? 'destructive' : 
                      user.profile?.role === 'lead' ? 'default' : 
                      user.profile?.role === 'qa' ? 'secondary' : 'outline'
                    }>
                      {user.profile?.role || 'developer'}
                    </Badge>
                    <span className="text-muted-foreground">{user.email}</span>
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>
            
            <Tabs defaultValue="overview" value={activeTab} onValueChange={setActiveTab} className="w-full">
              <TabsList className="grid grid-cols-3 mb-4">
                <TabsTrigger value="overview">Overview</TabsTrigger>
                <TabsTrigger value="activity">Activity</TabsTrigger>
                <TabsTrigger value="bugs">Bug Activity</TabsTrigger>
              </TabsList>
              
              <TabsContent value="overview" className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">User Information</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <div className="text-sm font-medium text-muted-foreground">Email</div>
                        <div>{user.email}</div>
                      </div>
                      <div>
                        <div className="text-sm font-medium text-muted-foreground">Role</div>
                        <div className="capitalize">{user.profile?.role || 'Developer'}</div>
                      </div>
                      <div>
                        <div className="text-sm font-medium text-muted-foreground">Joined</div>
                        <div>{format(new Date(user.created_at), 'PPP')}</div>
                      </div>
                      <div>
                        <div className="text-sm font-medium text-muted-foreground">Last Updated</div>
                        <div>{user.profile?.updated_at ? format(new Date(user.profile.updated_at), 'PPP') : 'Never'}</div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-lg">Bug Statistics</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <dl className="space-y-4">
                        <div className="flex items-center justify-between">
                          <dt className="flex items-center text-sm font-medium text-muted-foreground">
                            <Bug className="mr-2 h-4 w-4" />
                            Total Assigned
                          </dt>
                          <dd className="font-semibold">{user.stats.totalAssigned}</dd>
                        </div>
                        <div className="flex items-center justify-between">
                          <dt className="flex items-center text-sm font-medium text-muted-foreground">
                            <CheckCircle className="mr-2 h-4 w-4" />
                            Resolved
                          </dt>
                          <dd className="font-semibold">{user.stats.resolved}</dd>
                        </div>
                        <div className="flex items-center justify-between">
                          <dt className="flex items-center text-sm font-medium text-muted-foreground">
                            <AlertTriangle className="mr-2 h-4 w-4" />
                            High Priority
                          </dt>
                          <dd className="font-semibold">{user.stats.highPriority}</dd>
                        </div>
                        <div className="flex items-center justify-between">
                          <dt className="flex items-center text-sm font-medium text-muted-foreground">
                            <Clock className="mr-2 h-4 w-4" />
                            In Progress
                          </dt>
                          <dd className="font-semibold">{user.stats.inProgress}</dd>
                        </div>
                      </dl>
                    </CardContent>
                  </Card>
                  
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-lg">Performance</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-sm font-medium text-muted-foreground">Resolution Rate</span>
                            <span className="text-sm font-medium">
                              {user.stats.totalAssigned > 0 
                                ? `${Math.round((user.stats.resolved / user.stats.totalAssigned) * 100)}%` 
                                : 'N/A'}
                            </span>
                          </div>
                          <div className="h-2 bg-muted rounded-full overflow-hidden">
                            <div 
                              className="h-full bg-primary rounded-full" 
                              style={{ 
                                width: user.stats.totalAssigned > 0 
                                  ? `${Math.round((user.stats.resolved / user.stats.totalAssigned) * 100)}%` 
                                  : '0%' 
                              }}
                            />
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>
              
              <TabsContent value="activity">
                <Card>
                  <CardHeader>
                    <CardTitle>Activity Log</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ActivityLog 
                      activities={activities} 
                      loading={activitiesLoading} 
                      emptyMessage="No activities recorded for this user yet."
                      showBugReference={true}
                    />
                  </CardContent>
                </Card>
              </TabsContent>
              
              <TabsContent value="bugs">
                <Card>
                  <CardHeader>
                    <CardTitle>Bug Activity</CardTitle>
                  </CardHeader>
                  <CardContent>
                    {user.stats.totalAssigned === 0 ? (
                      <div className="text-center py-8 text-muted-foreground">
                        No bugs have been assigned to this user yet.
                      </div>
                    ) : (
                      <div className="text-center py-8">
                        <p className="text-muted-foreground">
                          Detailed bug activity coming soon.
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </>
        ) : (
          <div className="text-center py-8 text-muted-foreground">
            User details not found
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
