
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Loader2, Plus, Users } from "lucide-react";
import DataTable from "@/components/ui/data-table";
import TeamDialog from "@/components/teams/TeamDialog";
import TeamMembersDialog from "@/components/teams/TeamMembersDialog";
import { useToast } from "@/components/ui/use-toast";

type Team = {
  id: string;
  name: string;
  description: string | null;
  created_at: string;
  member_count: number;
};

const Teams = () => {
  const { toast } = useToast();
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [isTeamDialogOpen, setIsTeamDialogOpen] = useState(false);
  const [isMembersDialogOpen, setIsMembersDialogOpen] = useState(false);
  const [currentTeam, setCurrentTeam] = useState<Team | null>(null);

  const fetchTeams = async () => {
    try {
      setLoading(true);
      
      const { data: teamsData, error: teamsError } = await supabase
        .from('teams')
        .select('*')
        .order('name');
        
      if (teamsError) throw teamsError;
      
      // Get member counts for each team
      const teamsWithCounts = await Promise.all(
        teamsData.map(async (team) => {
          const { count, error } = await supabase
            .from('team_members')
            .select('*', { count: 'exact', head: true })
            .eq('team_id', team.id);
            
          return {
            ...team,
            member_count: error ? 0 : (count || 0)
          };
        })
      );
      
      setTeams(teamsWithCounts);
    } catch (error) {
      console.error('Error fetching teams:', error);
      toast({
        title: "Error fetching teams",
        description: "Please try again later.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTeams();

    // Subscribe to changes
    const channel = supabase
      .channel('teams-changes')
      .on('postgres_changes', { 
        event: '*', 
        schema: 'public', 
        table: 'teams' 
      }, () => {
        fetchTeams();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const handleOpenTeamDialog = (team?: Team) => {
    setCurrentTeam(team || null);
    setIsTeamDialogOpen(true);
  };

  const handleOpenMembersDialog = (team: Team) => {
    setCurrentTeam(team);
    setIsMembersDialogOpen(true);
  };
  
  const columns = [
    {
      header: "Name",
      accessorKey: "name",
      cell: (row: Team) => <div className="font-medium">{row.name}</div>
    },
    {
      header: "Description",
      accessorKey: "description",
      cell: (row: Team) => <div className="max-w-md truncate">{row.description || "No description"}</div>
    },
    {
      header: "Members",
      accessorKey: "member_count",
      cell: (row: Team) => (
        <Badge variant="secondary" className="cursor-pointer hover:bg-secondary/80" onClick={() => handleOpenMembersDialog(row)}>
          <Users className="h-3 w-3 mr-1" />
          {row.member_count}
        </Badge>
      )
    },
    {
      header: "Actions",
      accessorKey: "actions",
      enableSorting: false,
      cell: (row: Team) => (
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={() => handleOpenTeamDialog(row)}>
            Edit
          </Button>
          <Button size="sm" variant="outline" onClick={() => handleOpenMembersDialog(row)}>
            Manage Members
          </Button>
        </div>
      )
    }
  ];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Teams</h1>
        <Button onClick={() => handleOpenTeamDialog()}>
          <Plus className="h-4 w-4 mr-2" />
          Add Team
        </Button>
      </div>
      
      <Card>
        <CardHeader>
          <CardTitle>All Teams</CardTitle>
          <CardDescription>Manage your organization's teams and team members</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : (
            <DataTable data={teams} columns={columns} />
          )}
        </CardContent>
      </Card>

      {/* Team Dialog for adding/editing teams */}
      <TeamDialog 
        open={isTeamDialogOpen} 
        onOpenChange={setIsTeamDialogOpen}
        team={currentTeam}
        onSuccess={fetchTeams}
      />
      
      {/* Team Members Dialog */}
      <TeamMembersDialog
        open={isMembersDialogOpen}
        onOpenChange={setIsMembersDialogOpen}
        team={currentTeam}
      />
    </div>
  );
};

export default Teams;
