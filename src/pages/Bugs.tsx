
import { useState } from "react";
import BugList from "@/components/bugs/BugList";
import { Bug, BugStatus } from "@/types";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";

const fetchBugs = async (): Promise<Bug[]> => {
  const { data, error } = await supabase
    .from('bugs')
    .select(`
      *,
      reporter:reporter_id(id, name, email, avatar, role),
      assignee:assignee_id(id, name, email, avatar, role),
      project:project_id(id, name, description)
    `)
    .order('created_at', { ascending: false });

  if (error) {
    console.error("Error fetching bugs:", error);
    throw new Error(error.message);
  }

  return data || [];
};

const Bugs = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<string>("all");
  
  const { data: bugs, isLoading, error } = useQuery({
    queryKey: ['bugs'],
    queryFn: fetchBugs
  });

  const filteredBugs = bugs?.filter((bug) => {
    if (activeTab === "all") return true;
    return bug.status === activeTab;
  }) || [];

  if (error) {
    return (
      <div className="container mx-auto py-6 px-4">
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
          <p>Error loading bugs: {(error as Error).message}</p>
          <Button 
            variant="outline" 
            className="mt-2"
            onClick={() => window.location.reload()}
          >
            Try Again
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-6 px-4">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-3xl font-bold">Bugs</h2>
        <Button onClick={() => navigate("/report-bug")} className="flex items-center gap-2">
          <Plus className="h-4 w-4" />
          Report Bug
        </Button>
      </div>
      
      <Tabs 
        defaultValue="all" 
        className="w-full"
        value={activeTab}
        onValueChange={setActiveTab}
      >
        <TabsList className="mb-4 w-full md:w-auto">
          <TabsTrigger value="all">All Bugs</TabsTrigger>
          <TabsTrigger value="open">Open</TabsTrigger>
          <TabsTrigger value="in-progress">In Progress</TabsTrigger>
          <TabsTrigger value="resolved">Resolved</TabsTrigger>
          <TabsTrigger value="closed">Closed</TabsTrigger>
        </TabsList>
        
        {isLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-64 w-full" />
          </div>
        ) : (
          <TabsContent value={activeTab}>
            <BugList bugs={filteredBugs} />
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
};

export default Bugs;
