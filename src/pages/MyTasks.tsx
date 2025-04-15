
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { supabase } from '@/integrations/supabase/client';
import { Badge } from '@/components/ui/badge';

type BugStatus = 'open' | 'in-progress' | 'resolved' | 'closed';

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
  reporter?: {
    name: string;
  };
  assignee?: {
    name: string;
  };
}

const MyTasks = () => {
  const [bugs, setBugs] = useState<Bug[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const fetchBugs = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        
        if (!user) {
          setLoading(false);
          return;
        }
        
        const { data, error } = await supabase
          .from('bugs')
          .select(`
            *,
            reporter:reporter_id(name),
            assignee:assignee_id(name)
          `)
          .eq('assignee_id', user.id);
          
        if (error) throw error;
        
        // Type assertion to ensure compatibility with the Bug interface
        setBugs(data as unknown as Bug[]);
      } catch (error) {
        console.error('Error fetching bugs:', error);
      } finally {
        setLoading(false);
      }
    };
    
    fetchBugs();
  }, []);

  const getPriorityColor = (priority: string) => {
    switch (priority) {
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

  return (
    <div>
      <h1 className="text-3xl font-bold mb-6">My Tasks</h1>

      <div className="grid grid-cols-1 gap-6">
        {loading ? (
          <div className="text-center py-10">Loading tasks...</div>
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
                <div className="flex justify-between items-center">
                  <CardTitle className="text-xl">{bug.title}</CardTitle>
                  <Badge className={`${getPriorityColor(bug.priority)} text-white`}>
                    {bug.priority.charAt(0).toUpperCase() + bug.priority.slice(1)}
                  </Badge>
                </div>
                <CardDescription>
                  ID: {bug.id} • Reporter: {bug.reporter?.name || 'Unknown'}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="mb-4 line-clamp-3">{bug.description}</p>
                <div className="flex flex-wrap gap-2 text-sm text-muted-foreground">
                  <span>Status: <Badge variant="outline">{bug.status}</Badge></span>
                  {bug.environment && <span>Environment: {bug.environment}</span>}
                  <span>Created: {new Date(bug.created_at).toLocaleDateString()}</span>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
};

export default MyTasks;
