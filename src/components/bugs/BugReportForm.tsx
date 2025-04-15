
import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { 
  Form, 
  FormControl, 
  FormDescription, 
  FormField, 
  FormItem, 
  FormLabel, 
  FormMessage 
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  Alert,
  AlertDescription, 
  AlertTitle 
} from '@/components/ui/alert';
import { toast } from "sonner";
import { supabase } from '@/integrations/supabase/client';
import { useQuery } from '@tanstack/react-query';
import { AlertCircle, Upload } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';

const FormSchema = z.object({
  title: z.string().min(2, {
    message: "Title must be at least 2 characters.",
  }),
  description: z.string().min(10, {
    message: "Description must be at least 10 characters.",
  }),
  priority: z.enum(["low", "medium", "high", "critical"]),
  status: z.enum(["open", "in-progress", "resolved", "closed"]),
  projectId: z.string().uuid({ message: "Please select a project." }),
  moduleId: z.string().optional(),
  environment: z.string().optional(),
  stepsToReproduce: z.string().optional(),
  expectedResult: z.string().optional(),
  actualResult: z.string().optional(),
});

interface BugReportFormProps {
  onSubmit?: () => void;
}

const BugReportForm: React.FC<BugReportFormProps> = ({ onSubmit = () => {} }) => {
  const [status, setStatus] = useState<'idle' | 'error' | 'success' | 'loading'>('idle');
  const [files, setFiles] = useState<File[]>([]);
  const navigate = useNavigate();

  const form = useForm<z.infer<typeof FormSchema>>({
    resolver: zodResolver(FormSchema),
    defaultValues: {
      title: "",
      description: "",
      priority: "medium",
      status: "open",
      projectId: "",
      moduleId: "",
      environment: "",
      stepsToReproduce: "",
      expectedResult: "",
      actualResult: "",
    },
  });

  const { data: projects, isLoading, error } = useQuery({
    queryKey: ['projects'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('projects')
        .select('*');

      if (error) {
        throw error;
      }

      return data || [];
    }
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const selectedFiles = Array.from(e.target.files);
      setFiles(prev => [...prev, ...selectedFiles]);
    }
  };

  const removeFile = (index: number) => {
    setFiles(files.filter((_, i) => i !== index));
  };

  const uploadFiles = async (bugId: string) => {
    if (files.length === 0) return [];

    const uploadPromises = files.map(async (file) => {
      const fileExt = file.name.split('.').pop();
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`;
      const filePath = `${bugId}/${fileName}`;

      const { data, error } = await supabase.storage
        .from('bug_attachments')
        .upload(filePath, file);

      if (error) {
        console.error("Error uploading file:", error);
        return null;
      }

      const { data: publicUrlData } = supabase.storage
        .from('bug_attachments')
        .getPublicUrl(filePath);

      return {
        name: file.name,
        size: file.size,
        type: file.type,
        url: publicUrlData.publicUrl,
        bug_id: bugId
      };
    });

    const results = await Promise.all(uploadPromises);
    return results.filter(result => result !== null);
  };

  const handleReportBug = async (values: z.infer<typeof FormSchema>) => {
    setStatus('loading');
    try {
      // Generate a random UUID for the bug ID
      const bugId = crypto.randomUUID();
      
      const { error } = await supabase
        .from('bugs')
        .insert({
          id: bugId,
          title: values.title,
          description: values.description,
          priority: values.priority,
          status: values.status,
          project_id: values.projectId,
          module_id: values.moduleId || null,
          environment: values.environment || null,
          steps_to_reproduce: values.stepsToReproduce || null,
          expected_result: values.expectedResult || null,
          actual_result: values.actualResult || null,
          reporter_id: "b5a2994c-0842-4539-b11a-9aa9449379c5", // This will be replaced later with auth
        });

      if (error) {
        console.error("Error reporting bug:", error);
        setStatus('error');
        toast.error("Failed to report bug. Please try again.");
        return;
      }

      // Upload files
      if (files.length > 0) {
        const attachments = await uploadFiles(bugId);
        
        if (attachments.length > 0) {
          const { error: attachmentError } = await supabase
            .from('attachments')
            .insert(attachments);

          if (attachmentError) {
            console.error("Error saving attachments:", attachmentError);
            toast.error("Bug reported but failed to save attachments.");
          }
        }
      }

      setStatus('success');
      toast.success("Bug reported successfully!");
      form.reset();
      setFiles([]);
      navigate('/bugs');
      onSubmit();
    } catch (error) {
      console.error("Error reporting bug:", error);
      setStatus('error');
      toast.error("Failed to report bug. Please try again.");
    }
  };

  const StatusAlert = ({ status }: { status: 'idle' | 'error' | 'success' | 'loading' }) => {
    if (status === 'idle') return null;

    if (status === 'loading') {
      return (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Submitting</AlertTitle>
          <AlertDescription>Please wait while we process your bug report.</AlertDescription>
        </Alert>
      );
    }

    if (status === 'error') {
      return (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>
            There was a problem submitting your bug report. Please try again.
          </AlertDescription>
        </Alert>
      );
    }

    if (status === 'success') {
      return (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Success</AlertTitle>
          <AlertDescription>
            Your bug report has been submitted successfully.
          </AlertDescription>
        </Alert>
      );
    }

    return null;
  };

  return (
    <div className="space-y-6">
      <StatusAlert status={status} />
      <Form {...form}>
        <form onSubmit={form.handleSubmit(handleReportBug)} className="space-y-6">
          <FormField
            control={form.control}
            name="title"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Title</FormLabel>
                <FormControl>
                  <Input placeholder="Enter a brief title" {...field} />
                </FormControl>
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
                    className="resize-none min-h-32"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="priority"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Priority</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a priority" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="low">Low</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                      <SelectItem value="critical">Critical</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="status"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Status</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a status" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="open">Open</SelectItem>
                      <SelectItem value="in-progress">In Progress</SelectItem>
                      <SelectItem value="resolved">Resolved</SelectItem>
                      <SelectItem value="closed">Closed</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          <FormField
            control={form.control}
            name="projectId"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Project</FormLabel>
                <Select 
                  onValueChange={field.onChange} 
                  defaultValue={field.value}
                  disabled={isLoading}
                >
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a project" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {projects?.map((project) => (
                      <SelectItem key={project.id} value={project.id}>{project.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
          
          {/* File Upload Section */}
          <div className="space-y-2">
            <FormLabel>Attachments</FormLabel>
            <div className="border-dashed border-2 border-gray-300 rounded-md p-4 text-center cursor-pointer hover:border-primary/50 transition-colors">
              <Input 
                id="fileUpload"
                type="file" 
                multiple 
                className="hidden"
                onChange={handleFileChange}
              />
              <label htmlFor="fileUpload" className="cursor-pointer flex flex-col items-center justify-center">
                <Upload className="h-6 w-6 text-muted-foreground mb-2" />
                <span className="text-sm font-medium">Click to upload files or drag & drop</span>
                <span className="text-xs text-muted-foreground mt-1">Images, logs, or any relevant files</span>
              </label>
            </div>
            
            {files.length > 0 && (
              <div className="mt-4 space-y-2">
                <p className="text-sm font-medium">Selected Files:</p>
                <ul className="space-y-2">
                  {files.map((file, index) => (
                    <li key={index} className="flex items-center justify-between bg-muted p-2 rounded-md">
                      <div className="flex items-center">
                        <span className="text-sm truncate max-w-[200px]">{file.name}</span>
                        <span className="text-xs text-muted-foreground ml-2">({(file.size / 1024).toFixed(1)} KB)</span>
                      </div>
                      <Button 
                        type="button" 
                        variant="ghost" 
                        size="sm"
                        onClick={() => removeFile(index)}
                      >
                        Remove
                      </Button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
          
          <FormField
            control={form.control}
            name="moduleId"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Module (Optional)</FormLabel>
                <FormControl>
                  <Input placeholder="Specify the module" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="environment"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Environment (Optional)</FormLabel>
                <FormControl>
                  <Input placeholder="e.g., Chrome 110, iOS 16" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="stepsToReproduce"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Steps to Reproduce (Optional)</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder="List the steps to reproduce the bug"
                    className="resize-none"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="expectedResult"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Expected Result (Optional)</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder="Describe what you expected to happen"
                    className="resize-none"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="actualResult"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Actual Result (Optional)</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder="Describe what actually happened"
                    className="resize-none"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <Button disabled={status === 'loading'} type="submit">
            Report Bug
          </Button>
        </form>
      </Form>
    </div>
  );
};

export default BugReportForm;
