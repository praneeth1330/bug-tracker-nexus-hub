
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
      const { error } = await supabase
        .from('profiles')
        .update({ role: newRole })
        .eq('id', userId);
        
      if (error) {
        console.error('Error updating role:', error);
        toast.error('Failed to update user role');
        return;
      }
      
      // Update local state
      setUsers(prevUsers => 
        prevUsers.map(user => 
          user.id === userId 
            ? { 
                ...user, 
                profile: user.profile 
                  ? { ...user.profile, role: newRole } 
                  : { id: userId, role: newRole, name: 'Unknown' }
              } 
            : user
        )
      );
      
      toast.success('User role updated successfully');
    } catch (err) {
      console.error('Error changing role:', err);
      toast.error('Failed to change user role');
    }
  };
  
  const columns = [
    {
      header: "Name",
      accessorKey: "profile.name",
      cell: (row: UserWithProfile) => (
        <div>
          {row.profile?.name || 'Unknown'}
          <div className="text-xs text-muted-foreground">{row.email}</div>
        </div>
      )
    },
    {
      header: "Role",
      accessorKey: "profile.role",
      cell: (row: UserWithProfile) => {
        const role = row.profile?.role || 'developer';
        
        // Don't allow changing own role or if not current user's profile
        const isCurrentUser = profile?.id === row.id;
        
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
            
            {!isCurrentUser && (
              <select 
                className="text-xs border rounded px-1 py-0.5 ml-2"
                value={role}
                onChange={(e) => handleRoleChange(row.id, e.target.value)}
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
      cell: (row: UserWithProfile) => (
        <div className="text-sm">
          {format(new Date(row.created_at), 'MMM d, yyyy')}
        </div>
      )
    },
    {
      header: "Actions",
      accessorKey: "actions",
      enableSorting: false,
      cell: () => (
        <Button variant="ghost" size="sm" disabled>View Details</Button>
      )
    }
  ];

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
          {loading ? (
            <div className="flex justify-center items-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <DataTable 
              data={users} 
              columns={columns} 
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default UserManagement;
