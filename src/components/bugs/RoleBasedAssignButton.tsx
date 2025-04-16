
import React from 'react';
import { Dialog, DialogTrigger, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { UserPlus } from 'lucide-react';
import { toast } from 'sonner';

interface User {
  id: string;
  name: string;
  avatar?: string | null;
  role: string;
}

interface RoleBasedAssignButtonProps {
  currentUserRole: string;
  currentUserId: string;
  assigneeId?: string | null;
  availableUsers: User[];
  selectedAssigneeId: string;
  setSelectedAssigneeId: (id: string) => void;
  dialogOpen: boolean;
  setDialogOpen: (open: boolean) => void;
  onAssignToUser: () => void;
  onAssignToMe: () => void;
}

const RoleBasedAssignButton = ({
  currentUserRole,
  currentUserId,
  assigneeId,
  availableUsers,
  selectedAssigneeId,
  setSelectedAssigneeId,
  dialogOpen,
  setDialogOpen,
  onAssignToUser,
  onAssignToMe
}: RoleBasedAssignButtonProps) => {
  
  // Updated to include QA role in the list of roles that can assign to anyone
  const canAssignToAnyone = ['admin', 'lead', 'qa'].includes(currentUserRole);
  
  // Filter users based on role permissions
  const filteredUsers = canAssignToAnyone 
    ? availableUsers 
    : availableUsers.filter(user => user.id === currentUserId);

  // Handle case where developer tries to assign to someone else
  const handleAssignAttempt = () => {
    if (!canAssignToAnyone) {
      toast.info('As a developer, you can only assign bugs to yourself');
      // Set the selectedAssigneeId to the current user's ID before calling onAssignToMe
      setSelectedAssigneeId(currentUserId);
      onAssignToMe();
    } else {
      setDialogOpen(true);
    }
  };

  return (
    <>
      <div className="flex items-center justify-between">
        {canAssignToAnyone ? (
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm" className="flex items-center gap-1">
                <UserPlus className="h-3 w-3" /> Change
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Assign Bug</DialogTitle>
                <DialogDescription>
                  Select a team member to assign this bug to.
                </DialogDescription>
              </DialogHeader>
              <div className="py-4">
                <div className="space-y-4">
                  {filteredUsers.map(user => (
                    <div key={user.id} className="flex items-center gap-2">
                      <input
                        type="radio"
                        id={`user-${user.id}`}
                        name="assignee"
                        value={user.id}
                        checked={selectedAssigneeId === user.id}
                        onChange={() => setSelectedAssigneeId(user.id)}
                        className="h-4 w-4"
                      />
                      <label htmlFor={`user-${user.id}`} className="flex items-center gap-2 text-sm">
                        <Avatar className="h-5 w-5">
                          {user.avatar ? (
                            <AvatarImage src={user.avatar} alt={user.name} />
                          ) : (
                            <AvatarFallback>{user.name.charAt(0)}</AvatarFallback>
                          )}
                        </Avatar>
                        {user.name} <span className="text-xs text-muted-foreground">({user.role})</span>
                      </label>
                    </div>
                  ))}
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
                <Button onClick={onAssignToUser} disabled={!selectedAssigneeId}>
                  Assign
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        ) : (
          <Button 
            variant="outline" 
            size="sm" 
            className="flex items-center gap-1"
            onClick={handleAssignAttempt}
            disabled={assigneeId === currentUserId}
          >
            <UserPlus className="h-3 w-3" /> Assign to me
          </Button>
        )}
      </div>
    </>
  );
};

export default RoleBasedAssignButton;
