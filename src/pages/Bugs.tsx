
import { useState } from "react";
import BugList from "@/components/bugs/BugList";
import { Bug, BugStatus, BugPriority, UserRole } from "@/types";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";

const fetchBugs = async (): Promise<Bug[]> => {
  try {
    console.log("Fetching bugs from database...");
    // First, fetch the bugs
    const { data: bugsData, error: bugsError } = await supabase
      .from('bugs')
      .select('*')
      .order('created_at', { ascending: false });

    if (bugsError) {
      console.error("Error fetching bugs:", bugsError);
      throw bugsError;
    }
    
    console.log(`Fetched ${bugsData ? bugsData.length : 0} bugs`);
    if (!bugsData || bugsData.length === 0) return [];

    // Fetch profiles for reporter_ids and assignee_ids in a separate query
    const uniqueUserIds = new Set<string>();
    bugsData.forEach(bug => {
      if (bug.reporter_id) uniqueUserIds.add(bug.reporter_id);
      if (bug.assignee_id) uniqueUserIds.add(bug.assignee_id);
    });
    
    const { data: profilesData, error: profilesError } = await supabase
      .from('profiles')
      .select('*')
      .in('id', Array.from(uniqueUserIds));
    
    if (profilesError) throw profilesError;
    
    const profilesMap = new Map(profilesData?.map(profile => [profile.id, profile]) || []);

    // Fetch projects data
    const { data: projectsData, error: projectsError } = await supabase
      .from('projects')
      .select('*');
    
    if (projectsError) throw projectsError;
    
    const projectsMap = new Map(projectsData?.map(project => [project.id, project]) || []);

    // Map the data to our Bug type with proper type casting
    const bugs: Bug[] = bugsData.map(bug => ({
      id: bug.id,
      title: bug.title,
      description: bug.description,
      status: bug.status as BugStatus,
      priority: bug.priority as BugPriority,
      projectId: bug.project_id || "",
      project: bug.project_id ? {
        id: bug.project_id,
        name: projectsMap.get(bug.project_id)?.name || "Unknown Project",
        description: projectsMap.get(bug.project_id)?.description || "",
        teams: [] // Add empty teams array to match Bug type
      } : { 
        id: "", 
        name: "No Project", 
        description: "", 
        teams: [] 
      },
      moduleId: bug.module_id || "",
      module: bug.module_id || "",
      environment: bug.environment || "",
      stepsToReproduce: bug.steps_to_reproduce || "",
      expectedResult: bug.expected_result || "",
      actualResult: bug.actual_result || "",
      reporterId: bug.reporter_id || "",
      reporter: profilesMap.get(bug.reporter_id) ? {
        id: bug.reporter_id,
        name: profilesMap.get(bug.reporter_id)?.name || "Unknown User",
        email: "", // Not provided in profiles table
        role: (profilesMap.get(bug.reporter_id)?.role || "developer") as UserRole,
        avatar: profilesMap.get(bug.reporter_id)?.avatar
      } : { id: bug.reporter_id || "", name: "Unknown User", email: "", role: "developer" as UserRole },
      assigneeId: bug.assignee_id || "",
      assignee: bug.assignee_id && profilesMap.get(bug.assignee_id) ? {
        id: bug.assignee_id,
        name: profilesMap.get(bug.assignee_id)?.name || "Unknown User",
        email: "", // Not provided in profiles table
        role: (profilesMap.get(bug.assignee_id)?.role || "developer") as UserRole,
        avatar: profilesMap.get(bug.assignee_id)?.avatar
      } : undefined,
      teamId: bug.team_id || "",
      createdAt: bug.created_at || new Date().toISOString(),
      updatedAt: bug.updated_at || new Date().toISOString(),
    }));
    
    return bugs;
  } catch (error) {
    console.error("Error fetching bugs:", error);
    throw error;
  }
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
    toast.error(`Error loading bugs: ${(error as Error).message}`);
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
