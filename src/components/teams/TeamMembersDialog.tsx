import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Loader2, Search, Plus, UserCheck, UserMinus, UserX } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";

type Team = {
  id: string;
  name: string;
};

type TeamMember = {
  id: string;
  user_id: string;
  team_id: string;
  profile: {
    id: string;
    name: string;
    avatar: string | null;
    role: string;
  };
};

type UserProfile = {
  id: string;
  name: string;
  avatar: string | null;
  role: string;
};

interface TeamMembersDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  team: Team | null;
}

const TeamMembersDialog = ({ open, onOpenChange, team }: TeamMembersDialogProps) => {
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [nonMembers, setNonMembers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);
  
  const fetchTeamMembers = async () => {
    if (!team) return;
    
    try {
      setLoading(true);
      
      const { data: membersData, error: membersError } = await supabase
        .from('team_members')
        .select('id, team_id, user_id')
        .eq('team_id', team.id);
        
      if (membersError) throw membersError;
      
      if (!membersData || membersData.length === 0) {
        setTeamMembers([]);
        return;
      }
      
      const userIds = membersData.map(member => member.user_id);
      
      const { data: profilesData, error: profilesError } = await supabase
        .from('profiles')
        .select('*')
        .in('id', userIds);
        
      if (profilesError) throw profilesError;
      
      const teamMembersWithProfiles = membersData.map(member => {
        const profile = profilesData?.find(profile => profile.id === member.user_id) || {
          id: member.user_id,
          name: 'Unknown User',
          avatar: null,
          role: 'unknown'
        };
        
        return {
          id: member.id,
          team_id: member.team_id,
          user_id: member.user_id,
          profile: profile
        };
      });
      
      setTeamMembers(teamMembersWithProfiles);
    } catch (error) {
      console.error('Error fetching team members:', error);
      toast({
        title: "Error",
        description: "Failed to load team members",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const searchUsers = async (query: string) => {
    if (!team || !query.trim()) {
      setNonMembers([]);
      return;
    }
    
    try {
      setSearchLoading(true);
      
      const memberIds = teamMembers.map(member => member.profile.id);
      
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .ilike('name', `%${query}%`)
        .not('id', 'in', `(${memberIds.length > 0 ? memberIds.join(',') : '00000000-0000-0000-0000-000000000000'})`)
        .limit(5);
        
      if (error) throw error;
      setNonMembers(data || []);
    } catch (error) {
      console.error('Error searching users:', error);
    } finally {
      setSearchLoading(false);
    }
  };

  const addMember = async (userId: string) => {
    if (!team) return;
    
    try {
      const { error } = await supabase
        .from('team_members')
        .insert({
          team_id: team.id,
          user_id: userId
        });
        
      if (error) throw error;
      
      fetchTeamMembers();
      
      setSearchQuery("");
      setNonMembers([]);
      
      toast({
        title: "Member added",
        description: "User has been added to the team successfully.",
      });
    } catch (error) {
      console.error('Error adding team member:', error);
      toast({
        title: "Error",
        description: "Failed to add team member",
        variant: "destructive",
      });
    }
  };

  const removeMember = async (memberId: string) => {
    if (!team) return;
    
    try {
      const { error } = await supabase
        .from('team_members')
        .delete()
        .eq('id', memberId);
        
      if (error) throw error;
      
      setTeamMembers(teamMembers.filter(member => member.id !== memberId));
      
      toast({
        title: "Member removed",
        description: "User has been removed from the team.",
      });
    } catch (error) {
      console.error('Error removing team member:', error);
      toast({
        title: "Error",
        description: "Failed to remove team member",
        variant: "destructive",
      });
    }
  };

  useEffect(() => {
    if (open && team) {
      fetchTeamMembers();
    }
  }, [open, team]);

  useEffect(() => {
    const delaySearch = setTimeout(() => {
      if (searchQuery) {
        searchUsers(searchQuery);
      } else {
        setNonMembers([]);
      }
    }, 300);

    return () => clearTimeout(delaySearch);
  }, [searchQuery, teamMembers]);

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(part => part[0])
      .join('')
      .toUpperCase()
      .substring(0, 2);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Manage Team Members</DialogTitle>
        </DialogHeader>
        
        <div className="py-4">
          <div className="mb-4">
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search users to add..."
                className="pl-8 pr-10"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              {searchLoading && (
                <Loader2 className="absolute right-2.5 top-2.5 h-4 w-4 animate-spin text-muted-foreground" />
              )}
            </div>
            
            {nonMembers.length > 0 && (
              <div className="border rounded-md mt-2 divide-y">
                {nonMembers.map((user) => (
                  <div key={user.id} className="flex items-center justify-between p-2 hover:bg-muted">
                    <div className="flex items-center">
                      <Avatar className="h-8 w-8 mr-2">
                        {user.avatar ? (
                          <AvatarImage src={user.avatar} alt={user.name} />
                        ) : (
                          <AvatarFallback>{getInitials(user.name)}</AvatarFallback>
                        )}
                      </Avatar>
                      <div>
                        <p className="text-sm font-medium">{user.name}</p>
                        <p className="text-xs text-muted-foreground capitalize">{user.role}</p>
                      </div>
                    </div>
                    <Button size="sm" variant="ghost" className="h-8 w-8 p-0" onClick={() => addMember(user.id)}>
                      <Plus className="h-4 w-4" />
                      <span className="sr-only">Add user</span>
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
          
          <div className="mb-2">
            <h3 className="text-sm font-medium mb-2">Team Members ({teamMembers.length})</h3>
          </div>
          
          <div className="border rounded-md divide-y max-h-64 overflow-y-auto">
            {loading ? (
              <div className="flex items-center justify-center p-4">
                <Loader2 className="h-5 w-5 animate-spin text-primary mr-2" />
                <span>Loading team members...</span>
              </div>
            ) : teamMembers.length === 0 ? (
              <div className="p-4 text-center text-sm text-muted-foreground">
                This team has no members yet
              </div>
            ) : (
              teamMembers.map((member) => (
                <div key={member.id} className="flex items-center justify-between p-2 hover:bg-muted">
                  <div className="flex items-center">
                    <Avatar className="h-8 w-8 mr-2">
                      {member.profile.avatar ? (
                        <AvatarImage src={member.profile.avatar} alt={member.profile.name} />
                      ) : (
                        <AvatarFallback>{getInitials(member.profile.name)}</AvatarFallback>
                      )}
                    </Avatar>
                    <div>
                      <p className="text-sm font-medium">{member.profile.name}</p>
                      <p className="text-xs text-muted-foreground capitalize">{member.profile.role}</p>
                    </div>
                  </div>
                  <Button size="sm" variant="ghost" className="h-8 w-8 p-0 text-destructive hover:text-destructive hover:bg-destructive/10" onClick={() => removeMember(member.id)}>
                    <UserMinus className="h-4 w-4" />
                    <span className="sr-only">Remove user</span>
                  </Button>
                </div>
              ))
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default TeamMembersDialog;
