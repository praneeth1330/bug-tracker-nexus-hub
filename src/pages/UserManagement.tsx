
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { useToast } from "@/components/ui/use-toast";
import { useUser } from "@/hooks/use-user";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from "@/components/ui/table";
import { formatDistanceToNow } from "date-fns";
import { Loader2, AlertTriangle, Shield, ShieldCheck } from "lucide-react";
import { Navigate } from "react-router-dom";

type UserWithProfile = {
  id: string;
  email: string;
  created_at: string;
  profile: {
    id: string;
    name: string;
    role: string;
    avatar: string | null;
  } | null;
};

// Define the profile type for proper typing
type Profile = {
  id: string;
  name: string;
  role: string;
  avatar: string | null;
  [key: string]: any; // For any other fields that might be in the profile
};

// Define the user data type from RPC function
type UserData = {
  id: string;
  email: string;
  created_at: string;
};

const UserManagement = () => {
  const { toast } = useToast();
  const { user, profile } = useUser();
  const [users, setUsers] = useState<UserWithProfile[]>([]);
  const [loading, setLoading] = useState(true);

  // Check if current user is admin, redirect if not
  const isAdmin = profile?.role === 'admin';

  useEffect(() => {
    if (!isAdmin) return;
    
    const fetchUsers = async () => {
      try {
        setLoading(true);
        
        // Fetch all user profiles
        const { data: profiles, error: profilesError } = await supabase
          .from('profiles')
          .select('*');
          
        if (profilesError) throw profilesError;
        
        // Create a map of profiles by ID for easy lookup
        const profilesMap = new Map<string, Profile>();
        profiles?.forEach(profile => {
          profilesMap.set(profile.id, profile);
        });
        
        // Fetch users from auth schema via admin RPC
        const { data: userData, error: userError } = await supabase
          .rpc('get_users');
          
        if (userError) {
          // Fallback to just showing profiles if the RPC isn't available
          const usersFromProfiles = profiles?.map(profile => ({
            id: profile.id,
            email: "unknown@email.com",
            created_at: profile.created_at || new Date().toISOString(),
            profile
          }));
          
          setUsers(usersFromProfiles || []);
          return;
        }
        
        // Combine user data with profiles - properly typed now
        const usersWithProfiles = (userData as UserData[] || []).map((user) => ({
          id: user.id,
          email: user.email,
          created_at: user.created_at,
          profile: profilesMap.get(user.id) || null
        }));
        
        setUsers(usersWithProfiles);
      } catch (error) {
        console.error("Error fetching users:", error);
        toast({
          title: "Error fetching users",
          description: "Please try again later.",
          variant: "destructive"
        });
      } finally {
        setLoading(false);
      }
    };
    
    fetchUsers();
  }, [isAdmin, toast]);

  const handleRoleChange = async (userId: string, newRole: string) => {
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ role: newRole })
        .eq('id', userId);
        
      if (error) throw error;
      
      // Update local state
      setUsers(users.map(user => 
        user.id === userId && user.profile 
          ? { ...user, profile: { ...user.profile, role: newRole } } 
          : user
      ));
      
      toast({
        title: "Role updated",
        description: `User role has been updated to ${newRole}`,
      });
    } catch (error) {
      console.error("Error updating role:", error);
      toast({
        title: "Error updating role",
        description: "Please try again later.",
        variant: "destructive"
      });
    }
  };
  
  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(part => part[0])
      .join('')
      .toUpperCase()
      .substring(0, 2);
  };

  if (!isAdmin) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <ShieldCheck className="h-6 w-6 text-primary" />
        <h1 className="text-2xl font-bold">User Management</h1>
      </div>
      
      <Card>
        <CardHeader>
          <CardTitle>All Users</CardTitle>
          <CardDescription>
            Manage user roles and permissions. Only administrators can perform these actions.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : users.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <AlertTriangle className="h-8 w-8 text-muted-foreground mb-2" />
              <p className="text-muted-foreground">No users found</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>User</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Joined</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map(user => (
                  <TableRow key={user.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar className="h-8 w-8">
                          {user.profile?.avatar ? (
                            <AvatarImage src={user.profile.avatar} alt={user.profile?.name || ""} />
                          ) : (
                            <AvatarFallback>
                              {user.profile?.name ? getInitials(user.profile.name) : "??"}
                            </AvatarFallback>
                          )}
                        </Avatar>
                        <span className="font-medium">
                          {user.profile?.name || "Unknown User"}
                          {user.id === profile?.id && (
                            <Badge variant="outline" className="ml-2">You</Badge>
                          )}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>{user.email}</TableCell>
                    <TableCell>{formatDistanceToNow(new Date(user.created_at), { addSuffix: true })}</TableCell>
                    <TableCell>
                      <Badge 
                        variant={user.profile?.role === 'admin' ? "default" : "secondary"}
                        className={user.profile?.role === 'admin' ? "bg-primary" : ""}
                      >
                        {user.profile?.role || "Unknown"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {user.id !== profile?.id ? (
                        <Select
                          defaultValue={user.profile?.role || "developer"}
                          onValueChange={(value) => handleRoleChange(user.id, value)}
                        >
                          <SelectTrigger className="w-32">
                            <SelectValue placeholder="Select role" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="admin">Admin</SelectItem>
                            <SelectItem value="developer">Developer</SelectItem>
                            <SelectItem value="tester">Tester</SelectItem>
                            <SelectItem value="user">Basic User</SelectItem>
                          </SelectContent>
                        </Select>
                      ) : (
                        <div className="text-sm text-muted-foreground flex items-center">
                          <Shield className="h-4 w-4 mr-1" />
                          Current user
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default UserManagement;
