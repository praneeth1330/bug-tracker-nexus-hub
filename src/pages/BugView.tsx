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
  FileText,
  FileImage,
  FileAudio,
  FileVideo,
  FilePdf,
  FileArchive,
  FileCode,
  Activity
} from 'lucide-react';
import { toast } from "sonner";
import { Bug, BugStatus, BugPriority } from '@/types';
import { cn } from '@/lib/utils';
import { supabase } from '@/integrations/supabase/client';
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

const getCurrentUser = async () => {
  const { data } = await supabase.auth.getSession();
  if (data.session) {
    const { data: profileData, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', data.session.user.id)
      .single();
      
    if (error) {
      console.error('Error fetching profile:', error);
      return null;
    }
      
    return {
      id: data.session.user.id,
      name: profileData?.name || 'User',
      role: profileData?.role || 'developer',
      email: data.session.user.email || '',
      avatar: profileData?.avatar
    };
  }
  return null;
};

interface BugComment {
  id: string;
  bug_id: string;
  user_id: string;
  content: string;
  created_at: string;
  updated_at: string;
  user?: {
    id: string;
    name: string;
    avatar?: string | null;
    role: string;
  };
}

interface Attachment {
  id: string;
  bug_id: string;
  name: string;
  url: string;
  type: string;
  size: number;
  created_at: string;
  comment_id?: string | null;
}

interface User {
  id: string;
  name: string;
  avatar?: string | null;
  role: string;
}

const BugView = () => {
  const { bugId } = useParams();
  const navigate = useNavigate();
  const [comment, setComment] = useState('');
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const queryClient = useQueryClient();
  const [currentUser, setCurrentUser] = useState<{
    id: string;
    name: string;
    email: string;
    role: string;
    avatar?: string | null;
  } | null>(null);
  const [stepsDialogOpen, setStepsDialogOpen] = useState(false);
  const [newStep, setNewStep] = useState('');
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
  const [files, setFiles] = useState<FileList | null>(null);
  const [commentFiles, setCommentFiles] = useState<FileList | null>(null);
  const [assigneeDialogOpen, setAssigneeDialogOpen] = useState(false);
  const [selectedAssigneeId, setSelectedAssigneeId] = useState<string>("");
  const [availableUsers, setAvailableUsers] = useState<User[]>([]);
  const [bugActivities, setBugActivities] = useState<any[]>([]);
  const [activitiesLoading, setActivitiesLoading] = useState(false);

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const user = await getCurrentUser();
        if (user) {
          setCurrentUser(user);
        } else {
          toast.error('You must be logged in to view this page');
          navigate('/auth');
        }
      } catch (error) {
        console.error('Error fetching user:', error);
        toast.error('Error fetching user profile');
      }
    };
    
    fetchUser();
  }, [navigate]);

  useEffect(() => {
    const fetchAvailableUsers = async () => {
      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('*');
          
        if (error) throw error;
        
        if (data && data.length > 0) {
          const users = data.map(user => ({
            id: user.id,
            name: user.name,
            avatar: user.avatar,
            role: user.role
          }));
          setAvailableUsers(users);
        }
      } catch (error) {
        console.error('Error fetching users:', error);
      }
    };
    
    fetchAvailableUsers();
  }, []);

  const statusColors = {
    'open': 'bg-yellow-100 text-yellow-800 border-yellow-200',
    'in-progress': 'bg-blue-100 text-blue-800 border-blue-200',
    'resolved': 'bg-green-100 text-green-800 border-green-200',
    'closed': 'bg-gray-100 text-gray-800 border-gray-200',
    'in-review': 'bg-purple-100 text-purple-800 border-purple-200',
    'reopened': 'bg-orange-100 text-orange-800 border-orange-200',
  };

  const priorityColors = {
    'low': 'bg-green-100 text-green-800 border-green-200',
    'medium': 'bg-orange-100 text-orange-800 border-orange-200',
    'high': 'bg-red-100 text-red-800 border-red-200',
    'critical': 'bg-red-800 text-white border-red-900',
  };

  const fetchBug = async () => {
    try {
      const { data: bug, error: bugError } = await supabase
        .from('bugs')
        .select('*')
        .eq('id', bugId)
        .single();

      if (bugError) throw bugError;
      
      const userIds = [bug.reporter_id];
      if (bug.assignee_id) {
        userIds.push(bug.assignee_id);
      }
      
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('*')
        .in('id', userIds);
      
      if (profilesError) throw profilesError;
      
      let project = null;
      if (bug.project_id) {
        const { data: projectData, error: projectError } = await supabase
          .from('projects')
          .select('*')
          .eq('id', bug.project_id)
          .single();
        
        if (!projectError) {
          project = projectData;
        }
      }
      
      const reporter = profiles?.find(p => p.id === bug.reporter_id) || { 
        id: bug.reporter_id, name: "Unknown User", role: "developer", avatar: null 
      };
      
      const assignee = bug.assignee_id 
        ? profiles?.find(p => p.id === bug.assignee_id) 
        : null;
      
      return {
        ...bug,
        reporter,
        assignee,
        project
      };
    } catch (error) {
      console.error("Error fetching bug:", error);
      throw error;
    }
  };

  const fetchComments = async () => {
    try {
      const { data: comments, error: commentsError } = await supabase
        .from('bug_comments')
        .select('*')
        .eq('bug_id', bugId)
        .order('created_at', { ascending: true });
      
      if (commentsError) throw commentsError;
      
      if (comments && comments.length > 0) {
        const userIds = [...new Set(comments.map(c => c.user_id))];
        
        const { data: users, error: usersError } = await supabase
          .from('profiles')
          .select('*')
          .in('id', userIds);
        
        if (usersError) throw usersError;
        
        const commentsWithUsers = comments.map(comment => {
          const user = users?.find(u => u.id === comment.user_id);
          return {
            ...comment,
            user: user ? {
              id: user.id,
              name: user.name,
              avatar: user.avatar,
              role: user.role
            } : undefined
          };
        });

        const { data: commentAttachments, error: attachmentError } = await supabase
          .from('attachments')
          .select('*')
          .in('comment_id', comments.map(c => c.id));

        if (attachmentError) throw attachmentError;
        
        const commentsWithAttachments = commentsWithUsers.map(comment => {
          const attachments = commentAttachments?.filter(a => a.comment_id === comment.id) || [];
          return {
            ...comment,
            attachments
          };
        });
        
        return commentsWithAttachments;
      }
      
      return comments || [];
    } catch (error) {
      console.error("Error fetching comments:", error);
      throw error;
    }
  };

  const fetchAttachments = async () => {
    try {
      const { data: attachments, error } = await supabase
        .from('attachments')
        .select('*')
        .eq('bug_id', bugId)
        .is('comment_id', null);
      
      if (error) throw error;
      return attachments || [];
    } catch (error) {
      console.error("Error fetching attachments:", error);
      throw error;
    }
  };

  const fetchBugActivities = async (bugId: string) => {
    try {
      setActivitiesLoading(true);
      
      const { data, error } = await supabase
        .rpc('get_bug_activities', { p_bug_id: bugId });
        
      if (error) throw error;
      setBugActivities(data || []);
      
      return data || [];
    } catch (error) {
      console.error("Error fetching bug activities:", error);
      toast.error("Failed to load bug activities");
      return [];
    } finally {
      setActivitiesLoading(false);
    }
  };

  const { 
    data: bug, 
    isLoading: bugLoading, 
    error: bugError 
  } = useQuery({
    queryKey: ['bug', bugId],
    queryFn: fetchBug
  });

  const { 
    data: comments, 
    isLoading: commentsLoading 
  } = useQuery({
    queryKey: ['bug-comments', bugId],
    queryFn: fetchComments
  });

  const { 
    data: attachments, 
    isLoading: attachmentsLoading 
  } = useQuery({
    queryKey: ['bug-attachments', bugId],
    queryFn: fetchAttachments
  });

  const { 
    data: activities, 
    refetch: refetchActivities 
  } = useQuery({
    queryKey: ['bug-activities', bugId],
    queryFn: () => fetchBugActivities(bugId as string),
    enabled: !!bugId
  });

  const addCommentMutation = useMutation({
    mutationFn: async (commentContent: string) => {
      if (!currentUser) {
        throw new Error('You must be logged in to add comments');
      }
      
      const { data, error } = await supabase
        .from('bug_comments')
        .insert({
          bug_id: bugId as string,
          user_id: currentUser.id,
          content: commentContent
        })
        .select();
        
      if (error) throw error;
      
      if (commentFiles && commentFiles.length > 0 && data?.[0]?.id) {
        const commentId = data[0].id;
        const uploadPromises = [];
        
        for (let i = 0; i < commentFiles.length; i++) {
          const file = commentFiles[i];
          const filePath = `${currentUser.id}/${bugId}/comments/${commentId}/${Date.now()}-${file.name.toLowerCase().replace(/\s+/g, '_')}`;
          
          const uploadPromise = supabase.storage
            .from('bug_attachments')
            .upload(filePath, file)
            .then(async ({ data: uploadData, error: uploadError }) => {
              if (uploadError) throw uploadError;
              
              const { data: urlData } = supabase.storage
                .from('bug_attachments')
                .getPublicUrl(filePath);
                
              if (!urlData.publicUrl) {
                throw new Error('Failed to get public URL');
              }
              
              const { error: attachmentError } = await supabase
                .from('attachments')
                .insert({
                  bug_id: bugId,
                  comment_id: commentId,
                  name: file.name,
                  url: urlData.publicUrl,
                  size: file.size,
                  type: file.type
                });
                
              if (attachmentError) throw attachmentError;
            });
          
          uploadPromises.push(uploadPromise);
        }
        
        await Promise.all(uploadPromises);
      }
      
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bug-comments', bugId] });
      setComment('');
      setCommentFiles(null);
      toast.success('Comment added successfully');
    },
    onError: (error) => {
      toast.error(`Failed to add comment: ${(error as Error).message}`);
    }
  });

  const updateBugStatusMutation = useMutation({
    mutationFn: async (status: BugStatus) => {
      const { data, error } = await supabase
        .from('bugs')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', bugId as string)
        .select();
        
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bug', bugId] });
      refetchActivities();
      toast.success('Bug status updated');
    },
    onError: (error) => {
      toast.error(`Failed to update status: ${(error as Error).message}`);
    }
  });

  const updateBugPriorityMutation = useMutation({
    mutationFn: async (priority: BugPriority) => {
      const { data, error } = await supabase
        .from('bugs')
        .update({ priority, updated_at: new Date().toISOString() })
        .eq('id', bugId as string)
        .select();
        
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bug', bugId] });
      refetchActivities();
      toast.success('Bug priority updated');
    },
    onError: (error) => {
      toast.error(`Failed to update priority: ${(error as Error).message}`);
    }
  });

  const assignToMeMutation = useMutation({
    mutationFn: async () => {
      if (!currentUser) {
        throw new Error('You must be logged in to assign bugs');
      }
      
      const { data, error } = await supabase
        .from('bugs')
        .update({ 
          assignee_id: currentUser.id,
          updated_at: new Date().toISOString() 
        })
        .eq('id', bugId as string)
        .select();
        
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bug', bugId] });
      refetchActivities();
      toast.success('Bug assigned to you');
    },
    onError: (error) => {
      toast.error(`Failed to assign bug: ${(error as Error).message}`);
    }
  });

  const assignToUserMutation = useMutation({
    mutationFn: async (userId: string) => {
      if (!userId) {
        throw new Error('No user selected');
      }
      
      const { data, error } = await supabase
        .from('bugs')
        .update({ 
          assignee_id: userId,
          updated_at: new Date().toISOString() 
        })
        .eq('id', bugId as string)
        .select();
        
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bug', bugId] });
      refetchActivities();
      setAssigneeDialogOpen(false);
      setSelectedAssigneeId("");
      toast.success('Bug assigned successfully');
    },
    onError: (error) => {
      toast.error(`Failed to assign bug: ${(error as Error).message}`);
    }
  });

  const deleteBugMutation = useMutation({
    mutationFn: async () => {
      try {
        const { data: attachmentsData } = await supabase
          .from('attachments')
          .select('url')
          .eq('bug_id', bugId as string);
          
        if (attachmentsData && attachmentsData.length > 0) {
          for (const attachment of attachmentsData) {
            const url = attachment.url;
            try {
              const path = url.split('bug_attachments/')[1];
              if (path) {
                await supabase.storage
                  .from('bug_attachments')
                  .remove([path]);
              }
            } catch (error) {
              console.error('Error deleting file from storage:', error);
            }
          }
        }
        
        const { error: attachmentsError } = await supabase
          .from('attachments')
          .delete()
          .eq('bug_id', bugId as string);
          
        if (attachmentsError) throw attachmentsError;
        
        const { error: commentsError } = await supabase
          .from('bug_comments')
          .delete()
          .eq('bug_id', bugId as string);
          
        if (commentsError) throw commentsError;
        
        const { error: bugError } = await supabase
          .from('bugs')
          .delete()
          .eq('id', bugId as string);
          
        if (bugError) throw bugError;
      } catch (error) {
        console.error('Error during bug deletion:', error);
        throw error;
      }
    },
    onSuccess: () => {
      toast.success('Bug deleted successfully');
      navigate('/bugs');
    },
    onError: (error) => {
      toast.error(`Failed to delete bug: ${(error as Error).message}`);
      console.error('Delete error:', error);
    }
  });

  const addStepMutation = useMutation({
    mutationFn: async (step: string) => {
      if (!bug) throw new Error('Bug not found');
      
      const currentSteps = bug.steps_to_reproduce || '';
      const updatedSteps = currentSteps 
        ? `${currentSteps}\n${currentSteps.includes('Step') ? '' : 'Step 1: '}Step ${currentSteps.split('Step').length}: ${step}`
        : `Step 1: ${step}`;
      
      const { data, error } = await supabase
        .from('bugs')
        .update({ 
          steps_to_reproduce: updatedSteps,
          updated_at: new Date().toISOString() 
        })
        .eq('id', bugId as string)
        .select();
        
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bug', bugId] });
      toast.success('Step added successfully');
      setNewStep('');
      setStepsDialogOpen(false);
    },
    onError: (error) => {
      toast.error(`Failed to add step: ${(error as Error).message}`);
    }
  });

  const uploadFileMutation = useMutation({
    mutationFn: async (files: FileList) => {
      if (!files || files.length === 0) {
        throw new Error('No files selected');
      }
      
      const uploadResults = [];
      
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const filePath = `${currentUser?.id}/${bugId}/${Date.now()}-${file.name.toLowerCase().replace(/\s+/g, '_')}`;
        
        const { data: uploadData, error: uploadError } = await supabase.storage
          .from('bug_attachments')
          .upload(filePath, file);
          
        if (uploadError) throw uploadError;
        
        const { data: urlData } = supabase.storage
          .from('bug_attachments')
          .getPublicUrl(filePath);
          
        if (!urlData.publicUrl) {
          throw new Error('Failed to get public URL');
        }
        
        const { data: attachmentData, error: attachmentError } = await supabase
          .from('attachments')
          .insert({
            bug_id: bugId,
            name: file.name,
            url: urlData.publicUrl,
            size: file.size,
            type: file.type
          })
          .select();
          
        if (attachmentError) throw attachmentError;
        
        uploadResults.push(attachmentData[0]);
      }
      
      return uploadResults;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bug-attachments', bugId] });
      toast.success('Files uploaded successfully');
      setFiles(null);
      setUploadDialogOpen(false);
    },
    onError: (error) => {
      toast.error(`Failed to upload files: ${(error as Error).message}`);
    }
  });

  const deleteAttachmentMutation = useMutation({
    mutationFn: async (attachmentId: string) => {
      const { error } = await supabase
        .from('attachments')
        .delete()
        .eq('id', attachmentId);
        
      if (error) throw error;
      return attachmentId;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bug-attachments', bugId] });
      toast.success('Attachment deleted successfully');
    },
    onError: (error) => {
      toast.error(`Failed to delete attachment: ${(error as Error).message}`);
    }
  });

  const handleBack = () => {
    navigate('/bugs');
  };

  const handleAssignToMe = () => {
    assignToMeMutation.mutate();
  };

  const handleAssignToUser = () => {
    if (selectedAssigneeId) {
      assignToUserMutation.mutate(selectedAssigneeId);
    } else {
      toast.error('Please select a user to assign the bug to');
    }
  };

  const handleStatusChange = (status: BugStatus) => {
    updateBugStatusMutation.mutate(status);
  };

  const handlePriorityChange = (priority: BugPriority) => {
    updateBugPriorityMutation.mutate(priority);
  };

  const handleDelete = () => {
    setDeleteDialogOpen(true);
  };

  const confirmDelete = () => {
    deleteBugMutation.mutate();
    setDeleteDialogOpen(false);
  };

  const handleSubmitComment = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!comment.trim() && (!commentFiles || commentFiles.length === 0)) {
      toast.error('Please add a comment or attach a file');
      return;
    }
    
    addCommentMutation.mutate(comment);
  };

  const handleAddStep = () => {
    if (!newStep.trim()) return;
    addStepMutation.mutate(newStep);
  };

  const handleFileUpload = () => {
    if (!files || files.length === 0) return;
    uploadFileMutation.mutate(files);
  };

  const handleDeleteAttachment = (attachmentId: string) => {
    deleteAttachmentMutation.mutate(attachmentId);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "numeric"
    }).format(date);
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return bytes + ' B';
    else if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    else return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  const getFileIcon = (type: string) => {
    if (type.startsWith('image/')) return <FileImage className="h-10 w-10 text-blue-500" />;
    if (type.startsWith('video/')) return <FileVideo className="h-10 w-10 text-purple-500" />;
    if (type.startsWith('audio/')) return <FileAudio className="h-10 w-10 text-green-500" />;
    if (type.includes('pdf')) return <FilePdf className="h-10 w-10 text-red-500" />;
    if (type.includes('zip') || type.includes('rar') || type.includes('tar') || type.includes('gzip')) 
      return <FileArchive className="h-10 w-10 text-yellow-500" />;
    if (type.includes('javascript') || type.includes('typescript') || type.includes('html') || type.includes('css'))
      return <FileCode className="h-10 w-10 text-gray-500" />;
    if (type.startsWith('text/')) return <FileText className="h-10 w-10 text-muted-foreground" />;
    return <File className="h-10 w-10 text-muted-foreground" />;
  };

  const renderAttachmentContent = (attachment: Attachment) => {
    if (attachment.type.startsWith('image/')) {
      return (
        <div className="h-32 flex items-center justify-center bg-muted rounded overflow-hidden">
          <img 
            src={attachment.url} 
            alt={attachment.name} 
            className="h-full w-full object-contain" 
          />
        </div>
      );
    } else if (attachment.type.startsWith('video/')) {
      return (
        <div className="h-32 flex items-center justify-center bg-muted rounded overflow-hidden">
          <video 
            src={attachment.url} 
            controls 
            className="h-full w-full object-contain"
          >
            Your browser does not support the video tag.
          </video>
        </div>
      );
    } else {
      return (
        <div className="h-20 flex items-center justify-center bg-muted rounded">
          {getFileIcon(attachment.type)}
        </div>
      );
    }
  };

  if (bugLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-2">
          <Skeleton className="h-10 w-24" />
          <Skeleton className="h-10 w-1/2" />
        </div>
        <div className="flex flex-col lg:flex-row gap-6">
          <div className="flex-1 space-y-6">
            <Skeleton className="h-64 w-full" />
            <Skeleton className="h-48 w-full" />
          </div>
          <div className="w-full lg:w-80 space-y-6">
            <Skeleton className="h-40 w-full" />
            <Skeleton className="h-32 w-full" />
          </div>
        </div>
      </div>
    );
  }

  if (bugError) {
    toast.error(`Error loading bug: ${(bugError as Error).message}`);
    return (
      <Card>
        <CardHeader>
          <CardTitle>Bug not found</CardTitle>
          <CardDescription>
            The bug you're looking for doesn't exist or has been removed
          </CardDescription>
        </CardHeader>
        <CardFooter>
          <Button variant="outline" onClick={handleBack}>
            <ChevronLeft className="mr-2 h-4 w-4" /> Back to Bugs
          </Button>
        </CardFooter>
      </Card>
    );
  }

  if (!bug) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Bug not found</CardTitle>
          <CardDescription>
            The bug you're looking for doesn't exist or has been removed
          </CardDescription>
        </CardHeader>
        <CardFooter>
          <Button variant="outline" onClick={handleBack}>
            <ChevronLeft className="mr-2 h-4 w-4" /> Back to Bugs
          </Button>
        </CardFooter>
      </Card>
    );
  }

  const canDelete = currentUser && (
    currentUser.role === 'admin' || 
    currentUser.role === 'lead' || 
    currentUser.id === bug.reporter_id
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Button variant="outline" size="sm" onClick={handleBack}>
          <ChevronLeft className="mr-1 h-4 w-4" /> Back
        </Button>
        <h2 className="text-2xl font-bold">{bug.id}: {bug.title}</h2>
      </div>
      
      <div className="flex flex-col lg:flex-row gap-6">
        <div className="flex-1 space-y-6">
          <Card>
            <CardHeader>
              <div className="flex justify-between">
                <div>
                  <CardTitle>Bug Details</CardTitle>
                  <CardDescription>
                    Reported on {formatDate(bug.created_at)}
                  </CardDescription>
                </div>
                <div className="flex gap-2">
                  <Badge variant="outline" className={cn(statusColors[bug.status as keyof typeof statusColors] || 'bg-gray-100')}>
                    {bug.status}
                  </Badge>
                  <Badge variant="outline" className={cn(priorityColors[bug.priority as keyof typeof priorityColors] || 'bg-gray-100')}>
                    {bug.priority} priority
                  </Badge>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <h3 className="font-medium mb-1">Description</h3>
                <p className="text-sm">{bug.description}</p>
              </div>
              
              <Tabs defaultValue="details">
                <TabsList>
                  <TabsTrigger value="details">Details</TabsTrigger>
                  <TabsTrigger value="steps">Steps to Reproduce</TabsTrigger>
                  <TabsTrigger value="attachments">Attachments</TabsTrigger>
                  <TabsTrigger value="activity">Activity</TabsTrigger>
                </TabsList>
                <TabsContent value="details" className="pt-4 space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <h4 className="text-sm font-medium">Environment</h4>
                      <p className="text-sm text-muted-foreground">{bug.environment || 'Not specified'}</p>
                    </div>
                    <div>
                      <h4 className="text-sm font-medium">Module</h4>
                      <p className="text-sm text-muted-foreground">{bug.module_id || 'Not specified'}</p>
                    </div>
                  </div>
                  
                  <div>
                    <h4 className="text-sm font-medium">Expected Result</h4>
                    <p className="text-sm text-muted-foreground">{bug.expected_result || 'Not specified'}</p>
                  </div>
                  
                  <div>
                    <h4 className="text-sm font-medium">Actual Result</h4>
                    <p className="text-sm text-muted-foreground">{bug.actual_result || 'Not specified'}</p>
                  </div>
                </TabsContent>
                <TabsContent value="steps" className="pt-4">
                  <div className="space-y-4">
                    {bug.steps_to_reproduce ? (
                      <p className="text-sm whitespace-pre-line">{bug.steps_to_reproduce}</p>
                    ) : (
                      <p className="text-sm text-muted-foreground">No steps to reproduce provided</p>
                    )}
                    
                    <div className="flex flex-wrap gap-2">
                      <Dialog open={stepsDialogOpen} onOpenChange={setStepsDialogOpen}>
                        <DialogTrigger asChild>
                          <Button variant="outline" size="sm">
                            <Plus className="h-4 w-4 mr-1" /> Add Step
                          </Button>
                        </DialogTrigger>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>Add Reproduction Step</DialogTitle>
                            <DialogDescription>
                              Add a new step to help reproduce this bug.
                            </DialogDescription>
                          </DialogHeader>
                          <Textarea 
                            value={newStep}
                            onChange={(e) => setNewStep(e.target.value)}
                            placeholder="Describe the step to reproduce the bug..."
                            className="min-h-24"
                          />
                          <DialogFooter>
                            <Button variant="outline" onClick={() => setStepsDialogOpen(false)}>Cancel</Button>
                            <Button onClick={handleAddStep} disabled={!newStep.trim()}>Add Step</Button>
                          </DialogFooter>
                        </DialogContent>
                      </Dialog>
                    </div>
                  </div>
                </TabsContent>
                <TabsContent value="attachments" className="pt-4">
                  <div className="space-y-4">
                    {attachmentsLoading ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {[1, 2, 3].map((i) => (
                          <Skeleton key={i} className="h-32 w-full" />
                        ))}
                      </div>
                    ) : attachments && attachments.length > 0 ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {attachments.map((attachment: Attachment) => (
                          <div 
                            key={attachment.id} 
                            className="border rounded-md p-3 flex flex-col gap-2 relative group"
                          >
                            <div className="absolute opacity-0 group-hover:opacity-100 top-2 right-2 transition-opacity bg-white/80 dark:bg-gray-800/80 rounded-md z-10">
                              <button 
                                className="p-1 text-red-500 hover:text-red-700" 
                                onClick={() => handleDeleteAttachment(attachment.id)}
                                aria-label="Delete attachment"
                              >
                                <XCircle className="h-5 w-5" />
                              </button>
                            </div>
                            
                            {renderAttachmentContent(attachment)}
                            
                            <div className="flex flex-col gap-1">
                              <p className="text-sm font-medium truncate" title={attachment.name}>
                                {attachment.name}
                              </p>
                              <div className="flex justify-between items-center">
                                <span className="text-xs text-muted-foreground">
                                  {formatFileSize(attachment.size)}
                                </span>
                                <a
                                  href={attachment.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-primary hover:text-primary/80"
                                >
                                  <Download className="h-4 w-4" />
                                </a>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-8 text-muted-foreground">
                        No attachments available
                      </div>
                    )}
                    
                    <Dialog open={uploadDialogOpen} onOpenChange={setUploadDialogOpen}>
                      <DialogTrigger asChild>
                        <Button variant="outline" size="sm">
                          <Upload className="h-4 w-4 mr-1" /> Upload Files
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Upload Attachments</DialogTitle>
                          <DialogDescription>
                            Add screenshots or files that help explain the bug.
                          </DialogDescription>
                        </DialogHeader>
                        <div className="py-4">
                          <FileInput onChange={setFiles} />
                        </div>
                        <DialogFooter>
                          <Button variant="outline" onClick={() => setUploadDialogOpen(false)}>Cancel</Button>
                          <Button 
                            onClick={handleFileUpload} 
                            disabled={!files || files.length === 0}
                          >
                            Upload
                          </Button>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>
                  </div>
                </TabsContent>
                <TabsContent value="activity" className="pt-4">
                  <div className="space-y-4">
                    <ActivityLog 
                      activities={activities || []} 
                      loading={activitiesLoading} 
                      emptyMessage="No activity has been recorded for this bug yet."
                    />
                  </div>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle>Comments</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {commentsLoading ? (
                <div className="space-y-4">
                  <Skeleton className="h-24 w-full" />
                  <Skeleton className="h-24 w-full" />
                </div>
              ) : comments && comments.length > 0 ? (
                <div className="space-y-6">
                  {comments.map((comment: any) => (
                    <div key={comment.id} className="flex gap-4">
                      <Avatar className="h-10 w-10">
                        {comment.user?.avatar ? (
                          <AvatarImage src={comment.user.avatar} alt={comment.user?.name || 'User'} />
                        ) : (
                          <AvatarFallback>
                            {comment.user?.name?.charAt(0) || 'U'}
                          </AvatarFallback>
                        )}
                      </Avatar>
                      <div className="flex-1 space-y-1">
                        <div className="flex items-center justify-between">
                          <div>
                            <span className="font-medium">{comment.user?.name || 'Unknown User'}</span>
                            <span className="text-xs text-muted-foreground ml-2">
                              {formatDate(comment.created_at)}
                            </span>
                          </div>
                        </div>
                        <p className="text-sm">{comment.content}</p>

                        {comment.attachments && comment.attachments.length > 0 && (
                          <div className="flex flex-wrap gap-2 mt-2">
                            {comment.attachments.map((attachment: Attachment) => (
                              <div key={attachment.id} className="flex items-center gap-1 text-xs bg-muted p-1 rounded">
                                <a
                                  href={attachment.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-blue-600 hover:text-blue-800 flex items-center"
                                >
                                  <File className="h-3 w-3 mr-1" />
                                  {attachment.name}
                                </a>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  No comments yet
                </div>
              )}
              
              <Separator />
              
              <form onSubmit={handleSubmitComment} className="space-y-4">
                <Textarea 
                  placeholder="Add a comment..." 
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  className="min-h-24"
                />
                <div className="flex justify-between items-center">
                  <div>
                    <FileInput onChange={setCommentFiles} />
                  </div>
                  <Button 
                    type="submit" 
                    disabled={(!comment.trim() && (!commentFiles || commentFiles.length === 0)) || !currentUser}
                  >
                    <MessageSquare className="h-4 w-4 mr-1" /> Comment
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
        
        <div className="w-full lg:w-80 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>People</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">Reporter</p>
                  <div className="flex items-center gap-2 mt-1">
                    <Avatar className="h-6 w-6">
                      {bug.reporter?.avatar ? (
                        <AvatarImage src={bug.reporter.avatar} alt={bug.reporter?.name || 'Reporter'} />
                      ) : (
                        <AvatarFallback>{bug.reporter?.name?.charAt(0) || 'R'}</AvatarFallback>
                      )}
                    </Avatar>
                    <span className="text-sm">{bug.reporter?.name || 'Unknown'}</span>
                  </div>
                </div>
              </div>
              
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">Assignee</p>
                  <div className="flex items-center gap-2 mt-1">
                    {bug.assignee ? (
                      <>
                        <Avatar className="h-6 w-6">
                          {bug.assignee?.avatar ? (
                            <AvatarImage src={bug.assignee.avatar} alt={bug.assignee?.name || 'Assignee'} />
                          ) : (
                            <AvatarFallback>{bug.assignee?.name?.charAt(0) || 'A'}</AvatarFallback>
                          )}
                        </Avatar>
                        <span className="text-sm">{bug.assignee?.name}</span>
                      </>
                    ) : (
                      <span className="text-sm text-muted-foreground">Unassigned</span>
                    )}
                  </div>
                </div>
                <Dialog open={assigneeDialogOpen} onOpenChange={setAssigneeDialogOpen}>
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
                        {availableUsers.map(user => (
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
                      <Button variant="outline" onClick={() => setAssigneeDialogOpen(false)}>Cancel</Button>
                      <Button onClick={handleAssignToUser} disabled={!selectedAssigneeId}>
                        Assign
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle>Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button 
                className="w-full" 
                variant="outline"
                onClick={handleAssignToMe}
                disabled={!currentUser || (bug.assignee_id === currentUser?.id)}
              >
                Assign to me
              </Button>
              
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button className="w-full" variant="outline">
                    Change Status
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  <DropdownMenuItem onClick={() => handleStatusChange('open')}>
                    Open
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => handleStatusChange('in-progress')}>
                    In Progress
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => handleStatusChange('in-review')}>
                    In Review
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => handleStatusChange('resolved')}>
                    Resolved
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => handleStatusChange('closed')}>
                    Closed
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => handleStatusChange('reopened')}>
                    Reopened
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button className="w-full" variant="outline">
                    Update Priority
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  <DropdownMenuItem onClick={() => handlePriorityChange('low')}>
                    Low
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => handlePriorityChange('medium')}>
                    Medium
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => handlePriorityChange('high')}>
                    High
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => handlePriorityChange('critical')}>
                    Critical
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              
              {canDelete && (
                <Button 
                  className="w-full" 
                  variant="outline"
                  onClick={handleDelete}
                >
                  <Trash2 className="h-4 w-4 mr-1" /> Delete Bug
                </Button>
              )}
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center">
              <CardTitle className="flex-1">Recent Activity</CardTitle>
              <Activity className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent className="max-h-64 overflow-y-auto">
              <ActivityLog 
                activities={(activities || []).slice(0, 5)} 
                loading={activitiesLoading} 
                emptyMessage="No activity recorded yet."
              />
              {activities && activities.length > 5 && (
                <div className="text-center mt-4">
                  <Button variant="ghost" size="sm" onClick={() => document.querySelector('[value="activity"]')?.dispatchEvent(new MouseEvent('click'))}>
                    View All Activities
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
      
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete the bug {bugId} and all related data. This action cannot be undone.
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
    </div>
  );
};

export default BugView;
