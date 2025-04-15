
import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DataTable } from "@/components/ui/data-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { Tables } from '@/integrations/supabase/types';
import { useUser } from '@/hooks/use-user';
import { Loader2, UserPlus } from 'lucide-react';
import { UserDetailsDialog } from '@/components/user/UserDetailsDialog';
import { Skeleton } from '@/components/ui/skeleton';

// Define a type for the user data
type UserWithProfile = {
  id: string;
  email: string;
  created_at: string;
  profile?: Tables<'profiles'> | null;
}

const UserManagement = () => {
  const [users, setUsers] = useState<UserWithProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [detailsDialogOpen, setDetailsDialogOpen] = useState(false);
  const { profile } = useUser();
  
  useEffect(() => {
    const fetchUsers = async () => {
      try {
        setLoading(true);
        
        // Fetch users via RPC function
        const { data, error } = await supabase.rpc('get_users');
        
        if (error) {
          console.error('Error fetching users:', error);
          toast.error('Could not load users');
          return;
        }
        
        // Fetch profiles for each user
        if (data && data.length > 0) {
          const userIds = data.map(user => user.id);
          
          const { data: profiles, error: profileError } = await supabase
            .from('profiles')
            .select('*')
            .in('id', userIds);
            
          if (profileError) {
            console.error('Error fetching profiles:', profileError);
          }
          
          // Combine users with their profiles
          const usersWithProfiles = data.map(user => {
            const userProfile = profiles?.find(profile => profile.id === user.id);
            return {
              ...user,
              profile: userProfile || null
            } as UserWithProfile;
          });
          
          setUsers(usersWithProfiles);
        } else {
          setUsers([]);
        }
      } catch (err) {
        console.error('Error in user management:', err);
        toast.error('An error occurred while loading users');
      } finally {
        setLoading(false);
      }
    };
    
    fetchUsers();
  }, []);
  
  const handleRoleChange = async (userId: string, newRole: string) => {
    try {
      console.log(`Starting role update for user ${userId} to ${newRole}`);
      
      // Only admins can change roles
      if (profile?.role !== 'admin') {
        toast.error('Only administrators can change user roles');
        return;
      }
      
      // Get the current user before making changes for potential rollback
      const { data: currentProfile, error: fetchError } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', userId)
        .single();
        
      if (fetchError) {
        console.error('Error fetching current profile:', fetchError);
        toast.error('Failed to update user role - could not fetch current state');
        return;
      }
      
      const oldRole = currentProfile.role;
      console.log(`Current role: ${oldRole}, new role: ${newRole}`);
      
      // Start with optimistic UI update
      setUsers(prevUsers => 
        prevUsers.map(user => {
          if (user.id === userId && user.profile) {
            return {
              ...user,
              profile: { ...user.profile, role: newRole }
            };
          }
          return user;
        })
      );
      
      // Use proper error handling with try/catch
      try {
        // Update the role with proper error handling
        const { data: updatedProfile, error } = await supabase
          .from('profiles')
          .update({ role: newRole })
          .eq('id', userId)
          .select()
          .single();
          
        console.log("Update response:", { updatedProfile, error });
          
        if (error) {
          throw error; // This will be caught by our catch block below
        }
        
        // Confirm the successful update
        if (updatedProfile) {
          console.log("Successfully updated profile:", updatedProfile);
          
          // Update the UI with the confirmed profile from the server
          setUsers(prevUsers => 
            prevUsers.map(user => {
              if (user.id === userId) {
                return { 
                  ...user, 
                  profile: updatedProfile
                };
              }
              return user;
            })
          );
          
          toast.success(`User role successfully updated to ${newRole}`);
        } else {
          // This case should not occur with single(), but handle it just in case
          throw new Error('No profile data returned after update');
        }
      } catch (error) {
        console.error('Error during profile update:', error);
        toast.error('Failed to update user role in database');
        
        // Revert the optimistic update on error
        setUsers(prevUsers => 
          prevUsers.map(user => {
            if (user.id === userId && user.profile) {
              return { 
                ...user, 
                profile: { ...user.profile, role: oldRole } 
              };
            }
            return user;
          })
        );
      }
    } catch (err) {
      console.error('Error in role change process:', err);
      toast.error('Failed to change user role');
    }
  };

  const handleViewDetails = (userId: string) => {
    setSelectedUserId(userId);
    setDetailsDialogOpen(true);
  };
  
  const columns = [
    {
      header: "Name",
      accessorKey: "profile.name",
      cell: (user: UserWithProfile) => {
        return (
          <div>
            {user.profile?.name || 'Unknown'}
            <div className="text-xs text-muted-foreground">{user.email}</div>
          </div>
        );
      }
    },
    {
      header: "Role",
      accessorKey: "profile.role",
      cell: (user: UserWithProfile) => {
        const role = user.profile?.role || 'developer';
        
        // Don't allow changing own role or if current user is not admin
        const isCurrentUser = profile?.id === user.id;
        const isAdmin = profile?.role === 'admin';
        
        return (
          <div className="flex items-center gap-2">
            <Badge variant={
              role === 'admin' ? 'destructive' : 
              role === 'lead' ? 'default' : 
              role === 'qa' ? 'secondary' : 
              'outline'
            }>
              {role}
            </Badge>
            
            {!isCurrentUser && isAdmin && (
              <select 
                className="text-xs border rounded px-1 py-0.5 ml-2"
                value={role}
                onChange={(e) => handleRoleChange(user.id, e.target.value)}
              >
                <option value="developer">developer</option>
                <option value="qa">qa</option>
                <option value="lead">lead</option>
                <option value="admin">admin</option>
              </select>
            )}
          </div>
        );
      }
    },
    {
      header: "Joined",
      accessorKey: "created_at",
      cell: (user: UserWithProfile) => {
        return (
          <div className="text-sm">
            {format(new Date(user.created_at), 'MMM d, yyyy')}
          </div>
        );
      }
    },
    {
      header: "Actions",
      accessorKey: "actions",
      enableSorting: false,
      cell: (user: UserWithProfile) => {
        return (
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={() => handleViewDetails(user.id)}
          >
            View Details
          </Button>
        );
      }
    }
  ];

  const renderTableContent = () => {
    if (loading) {
      return (
        <div className="space-y-4">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="flex items-center space-x-4">
              <Skeleton className="h-12 w-12 rounded-full" />
              <div className="space-y-2">
                <Skeleton className="h-4 w-[250px]" />
                <Skeleton className="h-4 w-[200px]" />
              </div>
            </div>
          ))}
        </div>
      );
    }
    
    if (!users.length) {
      return (
        <div className="text-center py-8 text-muted-foreground">
          No users found.
        </div>
      );
    }
    
    return (
      <DataTable 
        data={users} 
        columns={columns} 
      />
    );
  };

  return (
    <div className="container mx-auto py-6 px-4">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">User Management</h1>
        <Button variant="outline" disabled className="flex items-center gap-2">
          <UserPlus className="h-4 w-4" />
          Invite User
        </Button>
      </div>
      
      <Card>
        <CardHeader>
          <CardTitle>Users</CardTitle>
        </CardHeader>
        <CardContent>
          {renderTableContent()}
        </CardContent>
      </Card>
      
      <UserDetailsDialog
        userId={selectedUserId || ''}
        open={detailsDialogOpen}
        onOpenChange={setDetailsDialogOpen}
      />
    </div>
  );
};

export default UserManagement;
