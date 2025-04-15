
import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { supabase } from '@/integrations/supabase/client';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';

const Reports = () => {
  const [statusData, setStatusData] = useState<{ name: string; value: number }[]>([]);
  const [priorityData, setPriorityData] = useState<{ name: string; value: number }[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  
  // Colors for the charts
  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8'];

  useEffect(() => {
    const fetchBugStats = async () => {
      try {
        setLoading(true);
        
        // Fetch bugs
        const { data: bugsData, error } = await supabase
          .from('bugs')
          .select('status, priority');
          
        if (error) throw error;
        
        if (bugsData && bugsData.length) {
          // Calculate bug status distribution
          const statusCounts = bugsData.reduce((acc, bug) => {
            acc[bug.status] = (acc[bug.status] || 0) + 1;
            return acc;
          }, {} as Record<string, number>);
          
          setStatusData(Object.entries(statusCounts).map(([name, value]) => ({
            name,
            value,
          })));
          
          // Calculate bug priority distribution
          const priorityCounts = bugsData.reduce((acc, bug) => {
            acc[bug.priority] = (acc[bug.priority] || 0) + 1;
            return acc;
          }, {} as Record<string, number>);
          
          setPriorityData(Object.entries(priorityCounts).map(([name, value]) => ({
            name,
            value,
          })));
        } else {
          // If no data, use placeholder
          setStatusData([
            { name: 'Open', value: 5 },
            { name: 'In Progress', value: 3 },
            { name: 'Resolved', value: 2 },
            { name: 'Closed', value: 1 },
          ]);
          
          setPriorityData([
            { name: 'Low', value: 2 },
            { name: 'Medium', value: 4 },
            { name: 'High', value: 3 },
            { name: 'Critical', value: 2 },
          ]);
        }
      } catch (error: any) {
        console.error("Error fetching bug statistics:", error);
        toast({
          variant: "destructive",
          title: "Error loading reports",
          description: error.message || "Could not load report data"
        });
        
        // Use placeholder data on error
        setStatusData([
          { name: 'Open', value: 5 },
          { name: 'In Progress', value: 3 },
          { name: 'Resolved', value: 2 },
          { name: 'Closed', value: 1 },
        ]);
        
        setPriorityData([
          { name: 'Low', value: 2 },
          { name: 'Medium', value: 4 },
          { name: 'High', value: 3 },
          { name: 'Critical', value: 2 },
        ]);
      } finally {
        setLoading(false);
      }
    };
    
    fetchBugStats();
  }, [toast]);
  
  if (loading) {
    return (
      <div className="space-y-6">
        <h2 className="text-3xl font-bold">Reports</h2>
        <div className="grid gap-6 md:grid-cols-2 mt-6">
          <Skeleton className="h-80" />
          <Skeleton className="h-80" />
        </div>
      </div>
    );
  }
  
  return (
    <div className="space-y-6">
      <h2 className="text-3xl font-bold">Reports</h2>
      
      <Tabs defaultValue="overview" className="w-full">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="trends">Trends</TabsTrigger>
          <TabsTrigger value="teams">Team Performance</TabsTrigger>
        </TabsList>
        
        <TabsContent value="overview" className="space-y-6">
          <div className="grid gap-6 md:grid-cols-2 mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Bug Status Distribution</CardTitle>
                <CardDescription>Current distribution of bugs by status</CardDescription>
              </CardHeader>
              <CardContent className="flex justify-center">
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={statusData}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {statusData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle>Bug Priority Distribution</CardTitle>
                <CardDescription>Current distribution of bugs by priority</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={priorityData}
                      margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="value" fill="#8884d8" name="Bug Count" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
        
        <TabsContent value="trends" className="pt-6">
          <Card>
            <CardHeader>
              <CardTitle>Bug Trends Over Time</CardTitle>
              <CardDescription>This feature is coming soon</CardDescription>
            </CardHeader>
            <CardContent className="h-64 flex items-center justify-center">
              <p className="text-muted-foreground">Trend analysis will be available soon</p>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="teams" className="pt-6">
          <Card>
            <CardHeader>
              <CardTitle>Team Performance</CardTitle>
              <CardDescription>This feature is coming soon</CardDescription>
            </CardHeader>
            <CardContent className="h-64 flex items-center justify-center">
              <p className="text-muted-foreground">Team performance metrics will be available soon</p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Reports;
