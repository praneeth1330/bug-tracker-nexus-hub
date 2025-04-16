
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { supabase } from '@/integrations/supabase/client';
import { Badge } from '@/components/ui/badge';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { BugStatus } from '@/types';

interface Bug {
  id: string;
  title: string;
  description: string;
  status: BugStatus;
  priority: string;
  reporter_id: string;
  assignee_id: string | null;
  created_at: string;
  updated_at: string;
  project_id: string | null;
  environment: string | null;
  reporter_name?: string;
  assignee_name?: string;
}

const MyTasks = () => {
  const [bugs, setBugs] = useState<Bug[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    const fetchBugs = async () => {
      try {
        setLoading(true);
        console.info('Fetching bugs from database...');
        
        // Get current user
        const { data: { user } } = await supabase.auth.getUser();
        
        if (!user) {
          setLoading(false);
          toast({
            title: "Authentication error",
            description: "You must be logged in to view your tasks",
            variant: "destructive"
          });
          navigate('/auth');
          return;
        }
        
        console.log("Current user ID:", user.id);
        
        // Get all bugs assigned to the current user
        const { data, error } = await supabase
          .from('bugs')
          .select(`
            id,
            title,
            description,
            status,
            priority,
            reporter_id,
            assignee_id,
            created_at,
            updated_at,
            project_id,
            environment
          `)
          .eq('assignee_id', user.id);
          
        if (error) {
          console.error("Error fetching bugs:", error);
          throw error;
        }
        
        console.log("Fetched bugs:", data?.length || 0, "bugs");
        
        // Now fetch the profiles separately
        if (data && data.length > 0) {
          // Get unique reporter and assignee IDs
          const userIds = new Set<string>();
          data.forEach(bug => {
            if (bug.reporter_id) userIds.add(bug.reporter_id);
            if (bug.assignee_id) userIds.add(bug.assignee_id);
          });
          
          console.log("Fetching profiles for", userIds.size, "users");
          
          // Fetch profiles for all those IDs
          const { data: profilesData, error: profilesError } = await supabase
            .from('profiles')
            .select('id, name')
            .in('id', Array.from(userIds));
            
          if (profilesError) {
            console.error("Error fetching profiles:", profilesError);
            throw profilesError;
          }
          
          console.log("Fetched", profilesData?.length || 0, "profiles");
          
          // Create a map of profile IDs to names
          const profileMap = new Map();
          profilesData?.forEach(profile => {
            profileMap.set(profile.id, profile.name);
          });
          
          // Add reporter and assignee names to the bugs
          const bugsWithNames = data.map(bug => ({
            ...bug,
            reporter_name: profileMap.get(bug.reporter_id) || 'Unknown',
            assignee_name: profileMap.get(bug.assignee_id) || 'Unknown'
          }));
          
          console.info(`Fetched ${bugsWithNames.length} bugs`);
          setBugs(bugsWithNames as Bug[]);
        } else {
          console.info('No bugs found');
          setBugs([]);
        }
      } catch (error) {
        console.error('Error fetching bugs:', error);
        toast({
          title: "Error loading tasks",
          description: "There was a problem loading your tasks. Please try again later.",
          variant: "destructive"
        });
      } finally {
        setLoading(false);
      }
    };
    
    fetchBugs();
  }, [toast, navigate]);

  const handleViewBug = (bugId: string) => {
    navigate(`/bugs/${bugId}`);
  };

  const getPriorityColor = (priority: string) => {
    switch (priority.toLowerCase()) {
      case 'low':
        return 'bg-blue-500 hover:bg-blue-600';
      case 'medium':
        return 'bg-yellow-500 hover:bg-yellow-600';
      case 'high':
        return 'bg-orange-500 hover:bg-orange-600';
      case 'critical':
        return 'bg-red-500 hover:bg-red-600';
      default:
        return 'bg-gray-500 hover:bg-gray-600';
    }
  };

  const getStatusBadge = (status: BugStatus) => {
    switch (status) {
      case 'open':
        return <Badge variant="outline" className="border-blue-500 text-blue-500">Open</Badge>;
      case 'in-progress':
        return <Badge variant="outline" className="border-yellow-500 text-yellow-500">In Progress</Badge>;
      case 'resolved':
        return <Badge variant="outline" className="border-green-500 text-green-500">Resolved</Badge>;
      case 'closed':
        return <Badge variant="outline" className="border-gray-500 text-gray-500">Closed</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <div>
      <h1 className="text-3xl font-bold mb-6">My Tasks</h1>

      <div className="grid grid-cols-1 gap-6">
        {loading ? (
          <div className="text-center py-10">
            <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-primary" />
            <p className="text-muted-foreground">Loading your tasks...</p>
          </div>
        ) : bugs.length === 0 ? (
          <Card>
            <CardContent className="pt-6">
              <div className="text-center py-10">
                <p className="text-lg text-muted-foreground">You don't have any tasks assigned to you.</p>
              </div>
            </CardContent>
          </Card>
        ) : (
          bugs.map(bug => (
            <Card key={bug.id} className="hover:shadow-md transition-shadow">
              <CardHeader className="pb-2">
                <div className="flex justify-between items-center flex-wrap gap-2">
                  <CardTitle className="text-xl">{bug.title}</CardTitle>
                  <Badge className={`${getPriorityColor(bug.priority)} text-white`}>
                    {bug.priority.charAt(0).toUpperCase() + bug.priority.slice(1)}
                  </Badge>
                </div>
                <CardDescription>
                  ID: {bug.id} • Reporter: {bug.reporter_name || 'Unknown'}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="mb-4 line-clamp-3">{bug.description}</p>
                <div className="flex flex-wrap gap-2 text-sm text-muted-foreground mb-4">
                  <span className="flex items-center">Status: {getStatusBadge(bug.status)}</span>
                  {bug.environment && <span>Environment: {bug.environment}</span>}
                  <span>Created: {new Date(bug.created_at).toLocaleDateString()}</span>
                </div>
                <Button 
                  variant="outline" 
                  className="mt-2" 
                  onClick={() => handleViewBug(bug.id)}
                >
                  View Details
                </Button>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
};

export default MyTasks;
