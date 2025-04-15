
import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { useUser } from '@/hooks/use-user';
import { BugStatus, BugPriority } from '@/types';
import { supabase } from '@/integrations/supabase/client';
import { FileInput } from './FileInput';
import ScreenRecorder from './ScreenRecorder';

const BugStatusValues = {
  OPEN: 'open',
  IN_PROGRESS: 'in-progress',
  RESOLVED: 'resolved',
  CLOSED: 'closed'
} as const;

const BugPriorityValues = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
  CRITICAL: 'critical'
} as const;

const bugFormSchema = z.object({
  title: z.string().min(3, {
    message: "Title must be at least 3 characters.",
  }),
  description: z.string().min(10, {
    message: "Description must be at least 10 characters.",
  }),
  status: z.enum([
    BugStatusValues.OPEN, 
    BugStatusValues.IN_PROGRESS, 
    BugStatusValues.RESOLVED, 
    BugStatusValues.CLOSED
  ]),
  priority: z.enum([
    BugPriorityValues.LOW, 
    BugPriorityValues.MEDIUM, 
    BugPriorityValues.HIGH, 
    BugPriorityValues.CRITICAL
  ]),
  project_id: z.string().optional(),
  team_id: z.string().optional(),
  assignee_id: z.string().optional(),
  environment: z.string().optional(),
  steps_to_reproduce: z.string().optional(),
  expected_result: z.string().optional(),
  actual_result: z.string().optional(),
  attachments: z.array(z.instanceof(File)).optional(),
  recording: z.instanceof(File).optional(),
});

export type BugFormValues = z.infer<typeof bugFormSchema>;

interface BugReportFormProps {
  onSubmit?: () => void;
}

interface Project {
  id: string;
  name: string;
}

interface TeamMember {
  id: string;
  name: string;
}

interface UserProfile {
  id: string;
  name: string;
}

const sanitizeFileName = (fileName: string): string => {
  return fileName
    .replace(/\s+/g, '_')
    .replace(/[^\w\-_.]/g, '')
    .toLowerCase();
};

export const BugReportForm = ({ onSubmit = () => {} }: BugReportFormProps) => {
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const { toast } = useToast();
  const { user: currentUser } = useUser();
  const [teams, setTeams] = useState<{ value: string, label: string }[]>([]);
  const [assignees, setAssignees] = useState<{ value: string, label: string }[]>([]);
  const [allUsers, setAllUsers] = useState<{ value: string, label: string }[]>([]);
  const [projects, setProjects] = useState<{ value: string, label: string }[]>([]);
  const [recording, setRecording] = useState<{ blob: Blob, file: File } | null>(null);
  
  const form = useForm<BugFormValues>({
    resolver: zodResolver(bugFormSchema),
    defaultValues: {
      title: "",
      description: "",
      status: BugStatusValues.OPEN,
      priority: BugPriorityValues.MEDIUM,
    },
  });
  
  useEffect(() => {
    const fetchProjects = async () => {
      const { data, error } = await supabase
        .from('projects')
        .select('id, name');
        
      if (error) {
        console.error('Error fetching projects:', error);
        return;
      }
      
      if (data) {
        setProjects(data.map(project => ({
          value: project.id,
          label: project.name
        })));
      }
    };
    
    fetchProjects();
  }, []);
  
  useEffect(() => {
    const fetchTeams = async () => {
      const { data, error } = await supabase
        .from('teams')
        .select('id, name');
        
      if (error) {
        console.error('Error fetching teams:', error);
        return;
      }
      
      if (data) {
        setTeams(data.map(team => ({
          value: team.id,
          label: team.name
        })));
      }
    };
    
    const fetchUsers = async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, name');
        
      if (error) {
        console.error('Error fetching users:', error);
        return;
      }
      
      if (data) {
        setAllUsers(data.map(user => ({
          value: user.id,
          label: user.name
        })));
        
        setAssignees(data.map(user => ({
          value: user.id,
          label: user.name
        })));
      }
    };
    
    fetchTeams();
    fetchUsers();
  }, []);

  useEffect(() => {
    const selectedTeamId = form.watch('team_id');
    
    const fetchTeamMembers = async () => {
      if (!selectedTeamId) {
        setAssignees(allUsers);
        return;
      }
      
      try {
        const { data: memberData, error: memberError } = await supabase
          .from('team_members')
          .select('user_id')
          .eq('team_id', selectedTeamId);
            
        if (memberError) {
          console.error('Error fetching team member IDs:', memberError);
          setAssignees(allUsers);
          return;
        }
          
        if (memberData && memberData.length > 0) {
          const userIds = memberData.map(member => member.user_id);
            
          const { data: profilesData, error: profilesError } = await supabase
            .from('profiles')
            .select('id, name')
            .in('id', userIds);
              
          if (profilesError) {
            console.error('Error fetching team member profiles:', profilesError);
            setAssignees(allUsers);
            return;
          }
            
          if (profilesData && profilesData.length > 0) {
            setAssignees(profilesData.map(profile => ({
              value: profile.id,
              label: profile.name
            })));
          } else {
            setAssignees(allUsers);
          }
        } else {
          setAssignees(allUsers);
        }
      } catch (e) {
        console.error('Error in team member fetch process:', e);
        setAssignees(allUsers);
      }
    };
    
    fetchTeamMembers();
  }, [form.watch('team_id'), allUsers]);

  const handleRecordingComplete = (blob: Blob, file: File) => {
    setRecording({ blob, file });
    const current = form.getValues('attachments') || [];
    form.setValue('attachments', [...current, file]);
    form.setValue('recording', file);
  };
  
  const verifyBugExists = async (bugId: string): Promise<boolean> => {
    try {
      const { data, error } = await supabase
        .from('bugs')
        .select('id')
        .eq('id', bugId)
        .maybeSingle();
      
      if (error) {
        console.error("Error verifying bug existence:", error);
        return false;
      }
      
      return !!data;
    } catch (error) {
      console.error("Exception while verifying bug:", error);
      return false;
    }
  };
  
  const handleSubmit = async (values: BugFormValues) => {
    if (!currentUser) {
      toast({
        variant: "destructive",
        title: "Authentication Error",
        description: "You must be logged in to report a bug",
      });
      return;
    }
    
    setStatus('loading');
    
    try {
      // Fixed the insert to make description required as per the schema
      const bugData = {
        id: `BUG-${Date.now()}`,
        title: values.title,
        description: values.description,  // This is now explicitly required
        status: values.status,
        priority: values.priority,
        project_id: values.project_id || null,
        team_id: values.team_id || null,
        assignee_id: values.assignee_id || null,
        environment: values.environment || null,
        steps_to_reproduce: values.steps_to_reproduce || null,
        expected_result: values.expected_result || null,
        actual_result: values.actual_result || null,
        reporter_id: currentUser.id,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      
      const { data: insertedBug, error: bugError } = await supabase
        .from('bugs')
        .insert(bugData)
        .select('id')
        .single();
        
      if (bugError) {
        console.error("Error creating bug:", bugError);
        throw bugError;
      }
      
      console.log("Bug created successfully, returned data:", insertedBug);
      
      if (!insertedBug || !insertedBug.id) {
        throw new Error("Failed to create bug: No data returned");
      }
      
      const bugId = insertedBug.id;
      
      const bugExists = await verifyBugExists(bugId);
      
      if (!bugExists) {
        throw new Error(`Bug ${bugId} was not properly created in the database. Cannot attach files.`);
      }
      
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      if (values.attachments && values.attachments.length > 0) {
        console.log(`Processing ${values.attachments.length} attachments for bug ${bugId}`);
        
        for (const file of values.attachments) {
          try {
            const originalName = file.name;
            const sanitizedFileName = sanitizeFileName(file.name);
            const fileName = `${currentUser.id}/${bugId}/${Date.now()}-${sanitizedFileName}`;
            
            console.log("Uploading file:", fileName);
            
            const { data: uploadData, error: uploadError } = await supabase.storage
              .from('bug_attachments')
              .upload(fileName, file, {
                cacheControl: '3600',
                upsert: false
              });
              
            if (uploadError) {
              console.error("Upload error:", uploadError);
              toast({
                variant: "destructive",
                title: "Upload Failed",
                description: `Failed to upload ${originalName}: ${uploadError.message}`
              });
              continue;
            }
            
            const { data: { publicUrl } } = supabase.storage
              .from('bug_attachments')
              .getPublicUrl(fileName);
              
            console.log("File uploaded successfully, saving attachment metadata");
            
            const bugStillExists = await verifyBugExists(bugId);
            
            if (!bugStillExists) {
              console.error("Bug not found when creating attachment:", bugId);
              toast({
                variant: "destructive",
                title: "Metadata Error",
                description: `Failed to link attachment to bug: Bug ${bugId} not found`
              });
              continue;
            }
              
            const { error: attachmentError } = await supabase
              .from('attachments')
              .insert({
                bug_id: bugId,
                name: originalName,
                url: publicUrl,
                type: file.type,
                size: file.size
              });
              
            if (attachmentError) {
              console.error("Attachment metadata error:", attachmentError);
              toast({
                variant: "destructive",
                title: "Metadata Error",
                description: `Failed to save metadata for ${originalName}: ${attachmentError.message}`
              });
            } else {
              console.log("Attachment metadata saved successfully");
            }
          } catch (error) {
            console.error("Error in upload process:", error);
            toast({
              variant: "destructive",
              title: "Upload Failed",
              description: `Failed to process an attachment: ${(error as Error).message}`
            });
            continue;
          }
        }
      }
      
      form.reset();
      setStatus('success');
      toast({
        title: "Success",
        description: "Bug report submitted successfully!"
      });
      
      setTimeout(() => {
        onSubmit();
      }, 1500);
    } catch (error: any) {
      console.error("Error submitting bug report:", error);
      setStatus('error');
      toast({
        variant: "destructive",
        title: "Submission Error",
        description: `Failed to submit bug report: ${error.message || "Unknown error"}`
      });
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-8">
        <FormField
          control={form.control}
          name="title"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Title</FormLabel>
              <FormControl>
                <Input placeholder="Enter a title for the bug" {...field} />
              </FormControl>
              <FormDescription>
                This is the title of the bug that will be displayed in the bug list.
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Description</FormLabel>
              <FormControl>
                <Textarea
                  placeholder="Describe the bug in detail"
                  className="resize-none"
                  {...field}
                />
              </FormControl>
              <FormDescription>
                Provide a detailed description of the bug.
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <div className="flex flex-col md:flex-row gap-4">
          <FormField
            control={form.control}
            name="status"
            render={({ field }) => (
              <FormItem className="w-full">
                <FormLabel>Status</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a status" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value={BugStatusValues.OPEN}>Open</SelectItem>
                    <SelectItem value={BugStatusValues.IN_PROGRESS}>In Progress</SelectItem>
                    <SelectItem value={BugStatusValues.RESOLVED}>Resolved</SelectItem>
                    <SelectItem value={BugStatusValues.CLOSED}>Closed</SelectItem>
                  </SelectContent>
                </Select>
                <FormDescription>
                  Select the current status of the bug.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
          
          <FormField
            control={form.control}
            name="priority"
            render={({ field }) => (
              <FormItem className="w-full">
                <FormLabel>Priority</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a priority" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value={BugPriorityValues.LOW}>Low</SelectItem>
                    <SelectItem value={BugPriorityValues.MEDIUM}>Medium</SelectItem>
                    <SelectItem value={BugPriorityValues.HIGH}>High</SelectItem>
                    <SelectItem value={BugPriorityValues.CRITICAL}>Critical</SelectItem>
                  </SelectContent>
                </Select>
                <FormDescription>
                  Set the priority of the bug.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        
        <div className="flex flex-col md:flex-row gap-4">
          <FormField
            control={form.control}
            name="project_id"
            render={({ field }) => (
              <FormItem className="w-full">
                <FormLabel>Project</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a project" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {projects.map((project) => (
                      <SelectItem key={project.value} value={project.value}>{project.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormDescription>
                  Assign the bug to a project.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
          
          <FormField
            control={form.control}
            name="team_id"
            render={({ field }) => (
              <FormItem className="w-full">
                <FormLabel>Team</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a team" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {teams.map((team) => (
                      <SelectItem key={team.value} value={team.value}>{team.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormDescription>
                  Assign the bug to a team.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
          
          <FormField
            control={form.control}
            name="assignee_id"
            render={({ field }) => (
              <FormItem className="w-full">
                <FormLabel>Assignee</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select an assignee" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {assignees.map((assignee) => (
                      <SelectItem key={assignee.value} value={assignee.value}>{assignee.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormDescription>
                  Assign the bug to a specific person.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        
        <FormField
          control={form.control}
          name="environment"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Environment</FormLabel>
              <FormControl>
                <Input placeholder="e.g., Production, Staging, Development" {...field} />
              </FormControl>
              <FormDescription>
                Specify the environment where the bug occurred.
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <FormField
          control={form.control}
          name="steps_to_reproduce"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Steps to Reproduce</FormLabel>
              <FormControl>
                <Textarea
                  placeholder="List the steps to reproduce the bug"
                  className="resize-none"
                  {...field}
                />
              </FormControl>
              <FormDescription>
                Provide clear steps to reproduce the bug.
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <FormField
          control={form.control}
          name="expected_result"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Expected Result</FormLabel>
              <FormControl>
                <Textarea
                  placeholder="Describe what you expected to happen"
                  className="resize-none"
                  {...field}
                />
              </FormControl>
              <FormDescription>
                Describe the expected outcome.
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <FormField
          control={form.control}
          name="actual_result"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Actual Result</FormLabel>
              <FormControl>
                <Textarea
                  placeholder="Describe what actually happened"
                  className="resize-none"
                  {...field}
                />
              </FormControl>
              <FormDescription>
                Describe the actual outcome.
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <FormField
          control={form.control}
          name="attachments"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Attachments</FormLabel>
              <FormControl>
                <FileInput
                  onChange={(files) => field.onChange(Array.from(files || []))}
                />
              </FormControl>
              <FormDescription>
                Attach any relevant files (e.g., screenshots, logs).
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <FormField
          control={form.control}
          name="recording"
          render={() => (
            <FormItem>
              <FormLabel>Screen Recording</FormLabel>
              <FormControl>
                <ScreenRecorder onRecordingComplete={handleRecordingComplete} />
              </FormControl>
              <FormDescription>
                Record your screen to demonstrate the bug.
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <Button disabled={status === 'loading'} type="submit">
          {status === 'loading' ? "Submitting..." : "Submit Bug Report"}
        </Button>
      </form>
    </Form>
  );
};
