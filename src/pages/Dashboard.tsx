
import { useState, useEffect } from "react";
import DashboardStats from "@/components/dashboard/DashboardStats";
import BugList from "@/components/bugs/BugList";
import { Bug } from "@/types";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";

const Dashboard = () => {
  const [bugs, setBugs] = useState<Bug[]>([]);
  const [loading, setLoading] = useState(true);
  const [priorityData, setPriorityData] = useState<{ name: string; value: number; color: string }[]>([]);
  const [statusData, setStatusData] = useState<{ name: string; value: number; color: string }[]>([]);
  const [weeklyBugData, setWeeklyBugData] = useState<{ name: string; bugs: number }[]>([]);
  const { toast } = useToast();

  // Priority and status colors
  const priorityColors = {
    low: "#36B37E",
    medium: "#FFB800",
    high: "#FF8B00",
    critical: "#FF5630"
  };
  
  const statusColors = {
    open: "#9b87f5",
    "in-progress": "#7848FF",
    "in-review": "#FFB800",
    resolved: "#36B37E",
    closed: "#6B7280",
    reopened: "#FF5630"
  };

  useEffect(() => {
    const fetchBugs = async () => {
      try {
        setLoading(true);
        
        // First fetch bugs data
        const { data: bugsData, error: bugsError } = await supabase
          .from('bugs')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(10);
          
        if (bugsError) throw bugsError;
        
        // Then separately fetch profiles for reporters and assignees
        const reporterIds = bugsData?.map(bug => bug.reporter_id).filter(Boolean) || [];
        const assigneeIds = bugsData?.map(bug => bug.assignee_id).filter(Boolean) || [];
        const userIds = [...new Set([...reporterIds, ...assigneeIds])];
        
        const { data: profilesData, error: profilesError } = await supabase
          .from('profiles')
          .select('*')
          .in('id', userIds);
          
        if (profilesError) throw profilesError;
        
        // Create a map of user profiles by ID for easy lookup
        const profilesMap = new Map();
        profilesData?.forEach(profile => {
          profilesMap.set(profile.id, profile);
        });
        
        // Transform to match Bug type
        const transformedBugs: Bug[] = bugsData?.map(bug => ({
          id: bug.id,
          title: bug.title,
          description: bug.description,
          status: bug.status as Bug['status'],
          priority: bug.priority as Bug['priority'],
          projectId: bug.project_id || "",
          project: null, // Would need to fetch full project data if needed
          reporterId: bug.reporter_id,
          reporter: profilesMap.get(bug.reporter_id) || null,
          assigneeId: bug.assignee_id || "",
          assignee: bug.assignee_id ? profilesMap.get(bug.assignee_id) || null : null,
          createdAt: bug.created_at,
          updatedAt: bug.updated_at || bug.created_at,
          environment: bug.environment,
          stepsToReproduce: bug.steps_to_reproduce,
          expectedResult: bug.expected_result,
          actualResult: bug.actual_result,
          teamId: bug.team_id || "",
          team: null, // Would need to fetch full team data if needed
          moduleId: bug.module_id || ""
        })) || [];
        
        setBugs(transformedBugs);
        
        // Calculate priority distribution
        const priorityCounts: Record<string, number> = {};
        transformedBugs.forEach(bug => {
          priorityCounts[bug.priority] = (priorityCounts[bug.priority] || 0) + 1;
        });
        
        const newPriorityData = Object.entries(priorityCounts).map(([name, value]) => ({
          name,
          value,
          color: priorityColors[name as keyof typeof priorityColors] || "#999"
        }));
        setPriorityData(newPriorityData);
        
        // Calculate status distribution
        const statusCounts: Record<string, number> = {};
        transformedBugs.forEach(bug => {
          statusCounts[bug.status] = (statusCounts[bug.status] || 0) + 1;
        });
        
        const newStatusData = Object.entries(statusCounts).map(([name, value]) => ({
          name,
          value,
          color: statusColors[name as keyof typeof statusColors] || "#999"
        }));
        setStatusData(newStatusData);
        
        // Generate weekly bug data
        // This is simplified - in a real app, you would aggregate by creation date
        const now = new Date();
        const weeklyData = [];
        for (let i = 8; i > 0; i--) {
          const weekDate = new Date();
          weekDate.setDate(now.getDate() - (i * 7));
          const weekName = `Week ${9-i}`;
          
          // Random count between 10-40 for demo purposes
          // In real app, filter bugs created during this week
          const bugCount = transformedBugs.length > 0 
            ? Math.floor(Math.random() * (transformedBugs.length / 2)) + 5
            : Math.floor(Math.random() * 30) + 10;
            
          weeklyData.push({
            name: weekName,
            bugs: bugCount
          });
        }
        setWeeklyBugData(weeklyData);
        
      } catch (error: any) {
        console.error("Error fetching dashboard data:", error);
        toast({
          variant: "destructive",
          title: "Error fetching data",
          description: error.message || "Could not load dashboard data"
        });
      } finally {
        setLoading(false);
      }
    };
    
    fetchBugs();
  }, [toast]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Skeleton className="h-80" />
          <Skeleton className="h-80" />
        </div>
        <Skeleton className="h-64" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <DashboardStats />
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Bug Trends</CardTitle>
            <CardDescription>Last 8 weeks</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <div className="h-80 px-2">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weeklyBugData} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="bugs" fill="#9b87f5" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle>Bug Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="status" className="w-full">
              <TabsList className="w-full mb-4">
                <TabsTrigger value="status" className="flex-1">By Status</TabsTrigger>
                <TabsTrigger value="priority" className="flex-1">By Priority</TabsTrigger>
              </TabsList>
              <TabsContent value="status" className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statusData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    >
                      {statusData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </TabsContent>
              <TabsContent value="priority" className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={priorityData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    >
                      {priorityData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
      
      <BugList 
        bugs={bugs} 
        title="Recently Reported Bugs"
        description="The most recently reported bugs across all projects"
        limitRows={5}
      />
    </div>
  );
};

export default Dashboard;
