import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bug as BugType, currentUser } from "@/types";
import { DataTable } from "@/components/ui/data-table";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Plus, ExternalLink, MoreHorizontal, Trash2 } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useMutation, useQueryClient } from "@tanstack/react-query";

interface BugListProps {
  bugs: BugType[];
  title?: string;
  description?: string;
  showAddButton?: boolean;
  limitRows?: number;
}

const formatDate = (dateString: string) => {
  const date = new Date(dateString);
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
};

const BugList = ({
  bugs,
  title = "All Bugs",
  description,
  showAddButton = true,
  limitRows,
}: BugListProps) => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [displayBugs, setDisplayBugs] = useState(
    limitRows ? bugs.slice(0, limitRows) : bugs
  );
  const [bugToDelete, setBugToDelete] = useState<BugType | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  const deleteBugMutation = useMutation({
    mutationFn: async (bugId: string) => {
      try {
        console.log("Deleting bug with ID:", bugId);
        
        const bugExists = await verifyBugExists(bugId);
        if (!bugExists) {
          console.log("Bug not found:", bugId);
          throw new Error(`Bug ${bugId} not found`);
        }
        
        const { data: attachmentsData } = await supabase
          .from('attachments')
          .select('url')
          .eq('bug_id', bugId);
        
        if (attachmentsData && attachmentsData.length > 0) {
          console.log("Found attachments to delete:", attachmentsData.length);
          for (const attachment of attachmentsData) {
            try {
              const path = attachment.url.split('bug_attachments/')[1];
              if (path) {
                console.log("Deleting file from storage:", path);
                await supabase.storage
                  .from('bug_attachments')
                  .remove([path]);
              }
            } catch (error) {
              console.error("Error deleting file from storage:", error);
            }
          }
        }
        
        const { error: attachmentsError } = await supabase
          .from('attachments')
          .delete()
          .eq('bug_id', bugId);
        
        if (attachmentsError) {
          console.error("Error deleting attachments:", attachmentsError);
          throw attachmentsError;
        }
        
        const { error: commentsError } = await supabase
          .from('bug_comments')
          .delete()
          .eq('bug_id', bugId);
        
        if (commentsError) {
          console.error("Error deleting comments:", commentsError);
          throw commentsError;
        }
        
        const { error: bugError } = await supabase
          .from('bugs')
          .delete()
          .eq('id', bugId);
        
        if (bugError) {
          console.error("Error deleting bug:", bugError);
          throw bugError;
        }
        
        console.log("Bug successfully deleted:", bugId);
        return bugId;
      } catch (error) {
        console.error("Error in deletion process:", error);
        throw error;
      }
    },
    onSuccess: () => {
      toast.success('Bug deleted successfully');
      queryClient.invalidateQueries({ queryKey: ['bugs'] });
      
      if (bugToDelete) {
        setDisplayBugs((prev) => prev.filter((bug) => bug.id !== bugToDelete.id));
      }
    },
    onError: (error) => {
      toast.error(`Failed to delete bug: ${(error as Error).message}`);
    }
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case "open":
        return "bg-status-open text-white";
      case "in-progress":
        return "bg-status-in-progress text-white";
      case "in-review":
        return "bg-status-in-review text-white";
      case "resolved":
        return "bg-status-resolved text-white";
      case "closed":
        return "bg-status-closed text-white";
      case "reopened":
        return "bg-status-reopened text-white";
      default:
        return "bg-gray-500 text-white";
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "low":
        return "bg-priority-low text-white";
      case "medium":
        return "bg-priority-medium text-white";
      case "high":
        return "bg-priority-high text-white";
      case "critical":
        return "bg-priority-critical text-white";
      default:
        return "bg-gray-500 text-white";
    }
  };

  const handleDeleteBug = (bug: BugType) => {
    setBugToDelete(bug);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = () => {
    if (bugToDelete) {
      deleteBugMutation.mutate(bugToDelete.id);
      setDeleteDialogOpen(false);
      setBugToDelete(null);
    }
  };

  const handleAssignToSelf = async (bugId: string) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        throw new Error("User not authenticated");
      }
      
      console.log("Assigning bug", bugId, "to user", user.id);
      
      const { error } = await supabase
        .from('bugs')
        .update({ 
          assignee_id: user.id,
          updated_at: new Date().toISOString() 
        })
        .eq('id', bugId);
      
      if (error) {
        console.error("Error assigning bug:", error);
        throw error;
      }
      
      toast.success('Bug assigned to you');
      queryClient.invalidateQueries({ queryKey: ['bugs'] });
      
      setDisplayBugs(prev => prev.map(bug => 
        bug.id === bugId ? { ...bug, assignee_id: user.id } : bug
      ));
    } catch (error) {
      console.error("Assign to self error:", error);
      toast.error(`Failed to assign bug: ${(error as Error).message}`);
    }
  };

  const columns = [
    {
      header: "ID",
      accessorKey: "id",
    },
    {
      header: "Title",
      accessorKey: "title",
      cell: (row: BugType) => (
        <Button
          variant="link"
          className="p-0 h-auto font-normal text-left"
          onClick={() => navigate(`/bugs/${row.id}`)}
        >
          {row.title}
        </Button>
      ),
    },
    {
      header: "Status",
      accessorKey: "status",
      cell: (row: BugType) => (
        <Badge className={`bug-status-badge ${getStatusColor(row.status)}`}>
          {row.status.replace("-", " ")}
        </Badge>
      ),
    },
    {
      header: "Priority",
      accessorKey: "priority",
      cell: (row: BugType) => (
        <Badge className={`bug-priority-badge ${getPriorityColor(row.priority)}`}>
          {row.priority}
        </Badge>
      ),
    },
    {
      header: "Project",
      accessorKey: "project.name",
      cell: (row: BugType) => row.project?.name || "—",
    },
    {
      header: "Reporter",
      accessorKey: "reporter.name",
      cell: (row: BugType) => row.reporter?.name || "—",
    },
    {
      header: "Created",
      accessorKey: "createdAt",
      cell: (row: BugType) => formatDate(row.createdAt),
    },
    {
      header: "",
      accessorKey: "actions",
      enableSorting: false,
      cell: (row: BugType) => {
        const userRole = currentUser.role;
        const isDeveloper = userRole === 'developer';
        const canAssignToAnyone = ['admin', 'lead', 'qa'].includes(userRole);
        
        return (
          <div className="flex justify-end">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon">
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => navigate(`/bugs/${row.id}`)}>
                  View Details
                </DropdownMenuItem>
                {(currentUser.role === "admin" ||
                  currentUser.role === "lead" ||
                  currentUser.id === row.assigneeId) && (
                  <>
                    <DropdownMenuItem>Edit</DropdownMenuItem>
                    <DropdownMenuSeparator />
                    {!row.assigneeId && (
                      <DropdownMenuItem onClick={() => isDeveloper 
                        ? handleAssignToSelf(row.id)
                        : toast("Assign functionality not implemented yet")}>
                        {isDeveloper ? "Assign to me" : "Assign"}
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuItem onClick={() => toast("Status change not implemented in this view")}>
                      Change Status
                    </DropdownMenuItem>
                  </>
                )}
                {(currentUser.role === "admin" ||
                  currentUser.role === "lead" ||
                  currentUser.id === row.reporterId) && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem 
                      className="text-destructive flex items-center"
                      onClick={() => handleDeleteBug(row)}
                    >
                      <Trash2 className="h-4 w-4 mr-1" /> Delete
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        );
      },
    },
  ];

  const handleAddBug = () => {
    navigate("/report-bug");
  };

  const verifyBugExists = async (bugId: string): Promise<boolean> => {
    try {
      console.log("Verifying bug exists:", bugId);
      const { data, error } = await supabase
        .from('bugs')
        .select('id')
        .eq('id', bugId)
        .maybeSingle();
      
      if (error) {
        console.error("Error verifying bug existence:", error);
        return false;
      }
      
      console.log("Bug verification result:", data ? "Exists" : "Does not exist");
      return !!data;
    } catch (error) {
      console.error("Exception while verifying bug:", error);
      return false;
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle>{title}</CardTitle>
          {description && <CardDescription>{description}</CardDescription>}
        </div>
        {showAddButton && (
          <Button onClick={handleAddBug}>
            <Plus className="mr-2 h-4 w-4" /> Report Bug
          </Button>
        )}
      </CardHeader>
      <CardContent>
        {bugs.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <p>No bugs found.</p>
            {showAddButton && (
              <Button variant="outline" onClick={handleAddBug} className="mt-4">
                <Plus className="mr-2 h-4 w-4" /> Report a bug
              </Button>
            )}
          </div>
        ) : (
          <>
            <DataTable data={displayBugs} columns={columns} />
            {limitRows && bugs.length > limitRows && (
              <div className="mt-4 flex justify-center">
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => navigate("/bugs")}
                >
                  View All Bugs <ExternalLink className="ml-2 h-4 w-4" />
                </Button>
              </div>
            )}
          </>
        )}
      </CardContent>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete the bug {bugToDelete?.id}. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="bg-destructive text-destructive-foreground">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
};

export default BugList;
