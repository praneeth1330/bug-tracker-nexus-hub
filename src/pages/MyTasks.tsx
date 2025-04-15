import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bug, CheckCircle, Clock, FilterX } from 'lucide-react';
import { Bug as BugType } from '@/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { Skeleton } from '@/components/ui/skeleton';

const MyTasks = () => {
  const [bugs, setBugs] = useState<BugType[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  
  useEffect(() => {
    const fetchMyTasks = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        
        if (!user) {
          throw new Error('User not authenticated');
        }
        
        const { data, error } = await supabase
          .from('bugs')
          .select(`
            *,
            project:projectId (*),
            reporter:reporterId (*),
            assignee:assigneeId (*)
          `)
          .eq('assigneeId', user.id)
          .order('updated_at', { ascending: false });
        
        if (error) throw error;
        
        const typeSafeBugs = data?.map(bug => ({
          ...bug,
          projectId: bug.project_id,
          reporterId: bug.reporter_id,
          createdAt: bug.created_at || '',
          updatedAt: bug.updated_at || ''
        })) || [];
        
        setBugs(typeSafeBugs);
      } catch (error) {
        console.error('Error fetching tasks:', error);
      } finally {
        setLoading(false);
      }
    };
    
    fetchMyTasks();
  }, []);
  
  const getBugStatusIcon = (status: string) => {
    switch (status) {
      case 'resolved':
      case 'closed':
        return <CheckCircle className="h-5 w-5 text-green-500" />;
      case 'in-progress':
      case 'in-review':
        return <Clock className="h-5 w-5 text-blue-500" />;
      default:
        return <Bug className="h-5 w-5 text-amber-500" />;
    }
  };
  
  const getBugPriorityColor = (priority: string) => {
    switch (priority) {
      case 'critical':
        return 'bg-red-100 text-red-800';
      case 'high':
        return 'bg-orange-100 text-orange-800';
      case 'medium':
        return 'bg-yellow-100 text-yellow-800';
      case 'low':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-slate-100 text-slate-800';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">My Tasks</h1>
        <Button onClick={() => navigate('/report-bug')}>Report Bug</Button>
      </div>
      
      {loading ? (
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <Card key={i} className="cursor-pointer hover:bg-accent/5 transition-colors">
              <CardHeader className="p-4">
                <div className="flex gap-3 items-start">
                  <Skeleton className="h-5 w-5 rounded-full" />
                  <div className="space-y-2 flex-1">
                    <Skeleton className="h-5 w-3/4" />
                    <Skeleton className="h-4 w-1/4" />
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-4 pt-0">
                <Skeleton className="h-4 w-full mb-2" />
                <Skeleton className="h-4 w-3/4" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : bugs.length > 0 ? (
        <div className="space-y-4">
          {bugs.map(bug => (
            <Card 
              key={bug.id} 
              className="cursor-pointer hover:bg-accent/5 transition-colors"
              onClick={() => navigate(`/bugs/${bug.id}`)}
            >
              <CardHeader className="p-4 pb-2">
                <div className="flex gap-3 items-start">
                  {getBugStatusIcon(bug.status)}
                  <div className="space-y-1 flex-1">
                    <div className="flex justify-between items-start">
                      <CardTitle className="text-lg font-medium line-clamp-1">{bug.title}</CardTitle>
                      <span className={`text-xs px-2 py-1 rounded-full font-medium ${getBugPriorityColor(bug.priority)}`}>
                        {bug.priority}
                      </span>
                    </div>
                    <CardDescription>
                      {bug.project?.name || 'Unknown Project'} · Bug ID: {bug.id}
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-4 pt-2">
                <p className="text-sm line-clamp-2 text-muted-foreground">
                  {bug.description}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <FilterX className="h-12 w-12 text-muted-foreground mb-4" />
          <h3 className="text-lg font-medium">No tasks assigned to you</h3>
          <p className="text-muted-foreground mt-1">
            When bugs are assigned to you, they'll appear here.
          </p>
          <Button 
            variant="outline" 
            className="mt-4"
            onClick={() => navigate('/bugs')}
          >
            Browse All Bugs
          </Button>
        </div>
      )}
    </div>
  );
};

export default MyTasks;
