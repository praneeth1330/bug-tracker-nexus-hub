import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { 
  ChevronLeft, 
  MessageSquare, 
  PaperclipIcon, 
  Send,
  Trash2, 
  UserPlus,
  Plus,
  Upload,
  Download,
  XCircle,
  File,
  Activity
} from 'lucide-react';
import { toast } from "sonner";
import { Bug, BugStatus, BugPriority } from '@/types';
import { cn } from '@/lib/utils';
import { supabase, trackCommentActivity, trackAssigneeChangeActivity } from '@/integrations/supabase/client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Skeleton } from '@/components/ui/skeleton';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { FileInput } from '@/components/bugs/FileInput';
import { ActivityLog } from '@/components/activity/ActivityLog';

const BugView = () => {
  const { bugId } = useParams<{ bugId: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [comment, setComment] = useState('');
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [files, setFiles] = useState<any[]>([]);
  const [isUploading, setIsUploading] = useState(false);

  const { data: bug, isLoading: isBugLoading, isError: isBugError } = useQuery({
    queryKey: ['bug', bugId],
    queryFn: async () => {
      if (!bugId) throw new Error("Bug ID is required");
      const { data, error } = await supabase
        .from('bugs')
        .select('*')
        .eq('id', bugId)
        .single();

      if (error) {
        console.error("Error fetching bug:", error);
        throw new Error(error.message);
      }
      return data as Bug;
    },
  });

  const { data: activities, isLoading: isActivitiesLoading, isError: isActivitiesError } = useQuery({
    queryKey: ['bugActivities', bugId],
    queryFn: async () => {
      if (!bugId) throw new Error("Bug ID is required");
      const { data, error } = await supabase
        .from('activities')
        .select('*, user:user_id(user_name, user_avatar, user_role)')
        .eq('bug_id', bugId)
        .order('created_at', { ascending: false })

      if (error) {
        console.error("Error fetching activities:", error);
        throw new Error(error.message);
      }

      // Flatten the user object
      const activitiesWithUser = data?.map(activity => ({
        ...activity,
        user_name: activity.user?.user_name || 'Unknown User',
        user_avatar: activity.user?.user_avatar || null,
        user_role: activity.user?.user_role || 'Unknown Role',
      }));

      return activitiesWithUser;
    },
  });

  const { data: profiles, isLoading: isProfilesLoading, isError: isProfilesError } = useQuery({
    queryKey: ['profiles'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')

      if (error) {
        console.error("Error fetching profiles:", error);
        throw new Error(error.message);
      }
      return data;
    },
  });

  const { mutate: addComment, isLoading: isAddCommentLoading } = useMutation({
    mutationFn: async () => {
      if (!bugId) throw new Error("Bug ID is required");
      if (!comment) throw new Error("Comment is required");

      const { data: authData, error: authError } = await supabase.auth.getUser();

      if (authError) {
        console.error("Error getting user:", authError);
        throw new Error(authError.message);
      }

      const { error } = await supabase
        .from('comments')
        .insert({
          bug_id: bugId,
          user_id: authData.user.id,
          content: comment,
        });

      if (error) {
        console.error("Error adding comment:", error);
        throw new Error(error.message);
      }

      // Track activity
      await trackCommentActivity(bugId, comment);

      return;
    },
    onSuccess: () => {
      toast.success("Comment added!");
      setComment('');
      queryClient.invalidateQueries({ queryKey: ['bugActivities', bugId] });
    },
    onError: (error: any) => {
      toast.error(error.message);
    },
  });

  const { mutate: updateBugStatus, isLoading: isUpdateBugStatusLoading } = useMutation({
    mutationFn: async (newStatus: BugStatus) => {
      if (!bugId) throw new Error("Bug ID is required");
      if (!bug) throw new Error("Bug is required");

      const { error } = await supabase
        .from('bugs')
        .update({ status: newStatus })
        .eq('id', bugId);

      if (error) {
        console.error("Error updating bug status:", error);
        throw new Error(error.message);
      }

      // Track activity
      await supabase.rpc('track_status_change', {
        bug_id: bugId,
        old_status: bug.status,
        new_status: newStatus
      });

      return;
    },
    onSuccess: () => {
      toast.success("Bug status updated!");
      queryClient.invalidateQueries({ queryKey: ['bug', bugId] });
      queryClient.invalidateQueries({ queryKey: ['bugActivities', bugId] });
    },
    onError: (error: any) => {
      toast.error(error.message);
    },
  });

  const { mutate: updateBugPriority, isLoading: isUpdateBugPriorityLoading } = useMutation({
    mutationFn: async (newPriority: BugPriority) => {
      if (!bugId) throw new Error("Bug ID is required");
      if (!bug) throw new Error("Bug is required");

      const { error } = await supabase
        .from('bugs')
        .update({ priority: newPriority })
        .eq('id', bugId);

      if (error) {
        console.error("Error updating bug priority:", error);
        throw new Error(error.message);
      }

      // Track activity
      await supabase.rpc('track_priority_change', {
        bug_id: bugId,
        old_priority: bug.priority,
        new_priority: newPriority
      });

      return;
    },
    onSuccess: () => {
      toast.success("Bug priority updated!");
      queryClient.invalidateQueries({ queryKey: ['bug', bugId] });
      queryClient.invalidateQueries({ queryKey: ['bugActivities', bugId] });
    },
    onError: (error: any) => {
      toast.error(error.message);
    },
  });

  const { mutate: updateBugAssignee, isLoading: isUpdateBugAssigneeLoading } = useMutation({
    mutationFn: async (newAssigneeId: string | null) => {
      if (!bugId) throw new Error("Bug ID is required");
      if (!bug) throw new Error("Bug is required");

      const { error } = await supabase
        .from('bugs')
        .update({ assignee_id: newAssigneeId })
        .eq('id', bugId);

      if (error) {
        console.error("Error updating bug assignee:", error);
        throw new Error(error.message);
      }

      // Track activity
      await trackAssigneeChangeActivity(bugId, bug.assignee_id, newAssigneeId);

      return;
    },
    onSuccess: () => {
      toast.success("Bug assignee updated!");
      queryClient.invalidateQueries({ queryKey: ['bug', bugId] });
      queryClient.invalidateQueries({ queryKey: ['bugActivities', bugId] });
    },
    onError: (error: any) => {
      toast.error(error.message);
    },
  });

  const { mutate: deleteBug, isLoading: isDeleteBugLoading } = useMutation({
    mutationFn: async () => {
      if (!bugId) throw new Error("Bug ID is required");

      const { error } = await supabase
        .from('bugs')
        .delete()
        .eq('id', bugId);

      if (error) {
        console.error("Error deleting bug:", error);
        throw new Error(error.message);
      }

      return;
    },
    onSuccess: () => {
      toast.success("Bug deleted!");
      navigate('/bugs');
    },
    onError: (error: any) => {
      toast.error(error.message);
    },
  });

  const handleStatusChange = (status: BugStatus) => {
    updateBugStatus(status);
  };

  const handlePriorityChange = (priority: BugPriority) => {
    updateBugPriority(priority);
  };

  const handleAssigneeChange = (assigneeId: string | null) => {
    updateBugAssignee(assigneeId);
  };

  const handleDelete = () => {
    deleteBug();
  };

  const handleFileSelect = (file: File | null) => {
    setSelectedFile(file);
  };

  const handleFileUpload = async () => {
    if (!selectedFile) {
      toast.error("No file selected");
      return;
    }

    setIsUploading(true);

    try {
      const { data: authData, error: authError } = await supabase.auth.getUser();

      if (authError) {
        console.error("Error getting user:", authError);
        throw new Error(authError.message);
      }

      const fileExt = selectedFile.name.split('.').pop();
      const fileName = `${Math.random()}.${fileExt}`;
      const filePath = `${authData.user.id}/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('bug-tracker')
        .upload(filePath, selectedFile, {
          cacheControl: '3600',
          upsert: false
        });

      if (uploadError) {
        console.error("Error uploading file:", uploadError);
        throw new Error(uploadError.message);
      }

      // File uploaded successfully, now save the file metadata to the database
      const { error: metadataError } = await supabase
        .from('files')
        .insert({
          bug_id: bugId,
          user_id: authData.user.id,
          file_name: selectedFile.name,
          file_path: filePath,
          file_size: selectedFile.size,
          file_type: selectedFile.type,
        });

      if (metadataError) {
        console.error("Error saving file metadata:", metadataError);
        throw new Error(metadataError.message);
      }

      toast.success("File uploaded successfully!");
      setSelectedFile(null);
      queryClient.invalidateQueries({ queryKey: ['bug', bugId] });
      // Fetch files again
      getFiles();
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setIsUploading(false);
    }
  };

  const getFiles = async () => {
    try {
      const { data, error } = await supabase
        .from('files')
        .select('*')
        .eq('bug_id', bugId);

      if (error) {
        console.error("Error fetching files:", error);
        throw new Error(error.message);
      }

      setFiles(data || []);
    } catch (error: any) {
      console.error("Error getting files:", error);
      toast.error(error.message);
    }
  };

  const downloadFile = async (filePath: string, fileName: string) => {
    try {
      const { data, error } = await supabase.storage
        .from('bug-tracker')
        .download(filePath);

      if (error) {
        console.error("Error downloading file:", error);
        throw new Error(error.message);
      }

      const url = window.URL.createObjectURL(data);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);

    } catch (error: any) {
      console.error("Error downloading file:", error);
      toast.error(error.message);
    }
  };

  const deleteFile = async (fileId: string) => {
    try {
      const { error } = await supabase
        .from('files')
        .delete()
        .eq('id', fileId);

      if (error) {
        console.error("Error deleting file:", error);
        throw new Error(error.message);
      }

      toast.success("File deleted successfully!");
      // Fetch files again
      getFiles();
    } catch (error: any) {
      console.error("Error deleting file:", error);
      toast.error(error.message);
    }
  };

  useEffect(() => {
    if (bugId) {
      getFiles();
    }
  }, [bugId]);

  if (isBugLoading) {
    return <div className="container py-12">
      <Card>
        <CardHeader>
          <CardTitle><Skeleton className="h-6 w-64" /></CardTitle>
          <CardDescription><Skeleton className="h-4 w-40" /></CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        </CardContent>
      </Card>
    </div>;
  }

  if (isBugError || !bug) {
    return <div className="container py-12">
      <Card>
        <CardHeader>
          <CardTitle>Error</CardTitle>
        </CardHeader>
        <CardContent>
          <p>Failed to load bug. Please check the ID and try again.</p>
        </CardContent>
      </Card>
    </div>;
  }

  return (
    <div className="container py-12">
      <Button variant="ghost" onClick={() => navigate('/bugs')}><ChevronLeft className="mr-2 h-4 w-4" /> Back to Bugs</Button>
      <Card>
        <CardHeader>
          <CardTitle>{bug.title}</CardTitle>
          <CardDescription>{bug.description}</CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="overview" className="w-full">
            <TabsList>
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="activity">Activity</TabsTrigger>
              <TabsTrigger value="attachments">Attachments</TabsTrigger>
            </TabsList>
            <TabsContent value="overview" className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <h3 className="text-lg font-semibold">Details</h3>
                  <Separator className="my-2" />
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <span className="font-bold">Status:</span>
                      <Badge variant="secondary">{bug.status}</Badge>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold">Priority:</span>
                      <Badge variant="outline">{bug.priority}</Badge>
                    </div>
                    {bug.assignee_id && (
                      <div className="flex items-center gap-2">
                        <span className="font-bold">Assignee:</span>
                        {profiles?.find(profile => profile.id === bug.assignee_id) ? (
                          <div className="flex items-center gap-2">
                            <Avatar className="h-6 w-6">
                              {profiles?.find(profile => profile.id === bug.assignee_id)?.user_avatar ? (
                                <AvatarImage src={profiles?.find(profile => profile.id === bug.assignee_id)?.user_avatar} alt={profiles?.find(profile => profile.id === bug.assignee_id)?.user_name || "User"} />
                              ) : (
                                <AvatarFallback>
                                  {profiles?.find(profile => profile.id === bug.assignee_id)?.user_name ? profiles?.find(profile => profile.id === bug.assignee_id)?.user_name.charAt(0).toUpperCase() : 'U'}
                                </AvatarFallback>
                              )}
                            </Avatar>
                            <span>{profiles?.find(profile => profile.id === bug.assignee_id)?.user_name}</span>
                          </div>
                        ) : (
                          <span>Unassigned</span>
                        )}
                      </div>
                    )}
                    <div className="flex items-center gap-2">
                      <span className="font-bold">Reported Date:</span>
                      <span>{new Date(bug.reported_date).toLocaleDateString()}</span>
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="text-lg font-semibold">Actions</h3>
                  <Separator className="my-2" />
                  <div className="space-y-2">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="outline" className="w-full justify-start gap-2">
                          Update Status
                          <ChevronLeft className="rotate-180 ml-auto h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent className="w-56">
                        <DropdownMenuItem onClick={() => handleStatusChange('open')}>Open</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleStatusChange('in_progress')}>In Progress</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleStatusChange('resolved')}>Resolved</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleStatusChange('closed')}>Closed</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>

                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="outline" className="w-full justify-start gap-2">
                          Update Priority
                          <ChevronLeft className="rotate-180 ml-auto h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent className="w-56">
                        <DropdownMenuItem onClick={() => handlePriorityChange('low')}>Low</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handlePriorityChange('medium')}>Medium</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handlePriorityChange('high')}>High</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handlePriorityChange('critical')}>Critical</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>

                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="outline" className="w-full justify-start gap-2">
                          Update Assignee
                          <ChevronLeft className="rotate-180 ml-auto h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent className="w-56">
                        <DropdownMenuItem onClick={() => handleAssigneeChange(null)}>Unassign</DropdownMenuItem>
                        <Separator />
                        {profiles?.map(profile => (
                          <DropdownMenuItem key={profile.id} onClick={() => handleAssigneeChange(profile.id)}>{profile.user_name}</DropdownMenuItem>
                        ))}
                      </DropdownMenuContent>
                    </DropdownMenu>

                    <AlertDialog>
                      <DialogTrigger asChild>
                        <Button variant="destructive" className="w-full">Delete Bug</Button>
                      </DialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                          <AlertDialogDescription>
                            This action cannot be undone. This will permanently delete the bug from our servers.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction onClick={handleDelete}>Continue</AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-lg font-semibold">Comments</h3>
                <Separator className="my-2" />
                <div className="space-y-2">
                  <Textarea 
                    placeholder="Add a comment..." 
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                  />
                  <Button onClick={addComment} disabled={isAddCommentLoading || !comment}><MessageSquare className="mr-2 h-4 w-4" /> Add Comment</Button>
                </div>
              </div>
            </TabsContent>
            <TabsContent value="activity" className="space-y-4">
              <h3 className="text-lg font-semibold">Activity Log</h3>
              <Separator className="my-2" />
              <ActivityLog activities={activities as any} loading={isActivitiesLoading} />
            </TabsContent>
            <TabsContent value="attachments" className="space-y-4">
              <h3 className="text-lg font-semibold">Attachments</h3>
              <Separator className="my-2" />

              <FileInput onFileSelect={handleFileSelect} />
              {selectedFile && (
                <div className="flex items-center justify-between">
                  <span>{selectedFile.name} ({selectedFile.size} bytes)</span>
                  <Button onClick={handleFileUpload} disabled={isUploading}>
                    {isUploading ? 'Uploading...' : <><Upload className="mr-2 h-4 w-4" /> Upload</>}
                  </Button>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {files.map((file) => (
                  <Card key={file.id}>
                    <CardHeader>
                      <CardTitle><File className="mr-2 h-4 w-4 inline-block" />{file.file_name}</CardTitle>
                      <CardDescription>{file.file_type} ({file.file_size} bytes)</CardDescription>
                    </CardHeader>
                    <CardContent className="flex items-center justify-between">
                      <Button variant="secondary" size="sm" onClick={() => downloadFile(file.file_path, file.file_name)}>
                        <Download className="mr-2 h-4 w-4" /> Download
                      </Button>
                      <AlertDialog>
                        <DialogTrigger asChild>
                          <Button variant="destructive" size="sm">
                            <Trash2 className="mr-2 h-4 w-4" /> Delete
                          </Button>
                        </DialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                            <AlertDialogDescription>
                              This action cannot be undone. This will permanently delete the file from our servers.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction onClick={() => deleteFile(file.id)}>Continue</AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
        <CardFooter>
          <small className="text-muted-foreground">Bug ID: {bug.id}</small>
        </CardFooter>
      </Card>
    </div>
  );
};

// Export the component as default
export default BugView;
