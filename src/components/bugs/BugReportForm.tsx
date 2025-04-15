
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { supabase } from '@/integrations/supabase/client';
import { useQuery } from '@tanstack/react-query';
import { AlertCircle, FileUp, Loader2, X } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp", "image/gif"];

const FormSchema = z.object({
  title: z.string().min(5, "Title must be at least 5 characters"),
  description: z.string().min(10, "Description must be at least 10 characters"),
  priority: z.enum(["low", "medium", "high", "critical"]),
  status: z.enum(["open", "in-progress", "resolved", "closed", "in-review", "reopened"]).default("open"),
  project_id: z.string().uuid().optional().nullable(),
  module_id: z.string().optional().nullable(),
  environment: z.string().optional().nullable(),
  steps_to_reproduce: z.string().optional().nullable(),
  expected_result: z.string().optional().nullable(),
  actual_result: z.string().optional().nullable(),
  files: z
    .array(
      z.object({
        file: z.instanceof(File),
        preview: z.string(),
      })
    )
    .optional(),
});

type FormValues = z.infer<typeof FormSchema>;

interface BugReportFormProps {
  onSubmit?: () => void;
}

const BugReportForm: React.FC<BugReportFormProps> = ({ onSubmit = () => {} }) => {
  const [status, setStatus] = useState<'idle' | 'error' | 'success' | 'loading'>('idle');
  const [fileErrors, setFileErrors] = useState<string[]>([]);
  const [selectedFiles, setSelectedFiles] = useState<Array<{ file: File, preview: string }>>([]);
  const navigate = useNavigate();

  const form = useForm<FormValues>({
    resolver: zodResolver(FormSchema),
    defaultValues: {
      title: "",
      description: "",
      priority: "medium",
      status: "open",
      project_id: null,
      module_id: null,
      environment: null,
      steps_to_reproduce: null,
      expected_result: null,
      actual_result: null,
      files: [],
    },
  });

  // Fetch current user
  const { data: currentUser } = useQuery({
    queryKey: ['currentUser'],
    queryFn: async () => {
      const { data: sessionData } = await supabase.auth.getSession();
      if (sessionData?.session) {
        return { id: sessionData.session.user.id };
      }
      return null;
    },
  });

  // Fetch projects for dropdown
  const { data: projects } = useQuery({
    queryKey: ['projects'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('projects')
        .select('id, name')
        .order('name');
      
      if (error) {
        throw error;
      }
      
      return data || [];
    },
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const errors: string[] = [];
    const newFiles: { file: File, preview: string }[] = [];
    
    if (e.target.files && e.target.files.length > 0) {
      Array.from(e.target.files).forEach(file => {
        // Validate file size
        if (file.size > MAX_FILE_SIZE) {
          errors.push(`${file.name} is too large. Maximum size is 10MB.`);
          return;
        }
        
        // Validate file type
        if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
          errors.push(`${file.name} has unsupported format. Use JPG, PNG, WebP or GIF.`);
          return;
        }
        
        // Create preview URL
        const preview = URL.createObjectURL(file);
        newFiles.push({ file, preview });
      });
    }
    
    setFileErrors(errors);
    if (errors.length === 0 && newFiles.length > 0) {
      setSelectedFiles([...selectedFiles, ...newFiles]);
      form.setValue("files", [...selectedFiles, ...newFiles]);
    }
  };

  const removeFile = (index: number) => {
    const updatedFiles = [...selectedFiles];
    URL.revokeObjectURL(updatedFiles[index].preview);
    updatedFiles.splice(index, 1);
    setSelectedFiles(updatedFiles);
    form.setValue("files", updatedFiles);
  };

  // Cleanup URLs on unmount
  useEffect(() => {
    return () => {
      selectedFiles.forEach(file => {
        URL.revokeObjectURL(file.preview);
      });
    };
  }, []);

  const handleSubmitForm = async (values: FormValues) => {
    if (!currentUser?.id) {
      toast.error("You must be logged in to submit a bug report");
      return;
    }

    setStatus('loading');
    
    try {
      // First insert the bug - IMPORTANT: We don't specify an ID field
      const { data: bugData, error: bugError } = await supabase
        .from('bugs')
        .insert({
          title: values.title,
          description: values.description,
          priority: values.priority,
          status: values.status || "open",
          project_id: values.project_id,
          module_id: values.module_id || null,
          environment: values.environment || null,
          steps_to_reproduce: values.steps_to_reproduce || null,
          expected_result: values.expected_result || null,
          actual_result: values.actual_result || null,
          reporter_id: currentUser.id
        })
        .select('id')
        .single();

      if (bugError) {
        throw bugError;
      }
      
      console.log("Bug created successfully:", bugData);
      
      // Check if storage bucket exists or create it first
      const { data: buckets } = await supabase
        .storage
        .listBuckets();
        
      const bucketExists = buckets?.some(bucket => bucket.name === 'bug_attachments');
      
      if (!bucketExists) {
        const { error: bucketError } = await supabase
          .storage
          .createBucket('bug_attachments', {
            public: true  // Make it public so we can access the images
          });
          
        if (bucketError) {
          console.error("Error creating bucket:", bucketError);
          toast.error("Failed to create storage bucket");
        }
      }
      
      // Upload files if any
      if (selectedFiles.length > 0 && bugData?.id) {
        await Promise.all(selectedFiles.map(async ({ file }) => {
          const fileExt = file.name.split('.').pop();
          const filePath = `${bugData.id}/${Date.now()}.${fileExt}`;
          
          console.log(`Uploading ${file.name} to ${filePath}`);
          
          const { error: uploadError, data: uploadData } = await supabase.storage
            .from('bug_attachments')
            .upload(filePath, file);
            
          if (uploadError) {
            console.error("File upload error:", uploadError);
            throw uploadError;
          }
          
          console.log("File uploaded successfully:", uploadData);
          
          // Get file URL
          const { data: urlData } = supabase.storage
            .from('bug_attachments')
            .getPublicUrl(filePath);
            
          console.log("File public URL:", urlData);
            
          // Save attachment reference in the database
          const { error: attachmentError } = await supabase
            .from('attachments')
            .insert({
              bug_id: bugData.id,
              name: file.name,
              type: file.type,
              size: file.size,
              url: urlData.publicUrl
            });
            
          if (attachmentError) {
            console.error("Attachment record error:", attachmentError);
            throw attachmentError;
          }
          
          console.log("Attachment record created successfully");
        }));
      }
      
      setStatus('success');
      toast.success("Bug reported successfully!");
      
      setTimeout(() => {
        onSubmit();
      }, 1500);
    } catch (error: any) {
      console.error("Error submitting bug report:", error);
      setStatus('error');
      toast.error(`Failed to submit bug report: ${error.message || "Unknown error"}`);
    }
  };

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

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleSubmitForm)} className="space-y-6">
        <FormField
          control={form.control}
          name="title"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Bug Title</FormLabel>
              <FormControl>
                <Input placeholder="Enter a descriptive title" {...field} />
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
                  rows={4}
                  {...field} 
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <FormField
            control={form.control}
            name="priority"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Priority</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select priority" />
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
            name="project_id"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Project</FormLabel>
                <Select 
                  onValueChange={field.onChange} 
                  defaultValue={field.value || undefined}
                >
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select project (optional)" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {projects?.map(project => (
                      <SelectItem key={project.id} value={project.id}>
                        {project.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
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
                <Input 
                  placeholder="Environment where the bug occurs (e.g., Production, Development)" 
                  {...field} 
                  value={field.value || ''}
                />
              </FormControl>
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
                  rows={3}
                  {...field}
                  value={field.value || ''}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <FormField
            control={form.control}
            name="expected_result"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Expected Result</FormLabel>
                <FormControl>
                  <Textarea 
                    placeholder="What did you expect to happen?" 
                    rows={3}
                    {...field}
                    value={field.value || ''}
                  />
                </FormControl>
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
                    placeholder="What actually happened?" 
                    rows={3}
                    {...field}
                    value={field.value || ''}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        {/* File upload */}
        <FormItem>
          <FormLabel>Attachments</FormLabel>
          <FormDescription>
            Upload screenshots or other files to help explain the bug (10MB max per file)
          </FormDescription>
          
          <div className="flex flex-col space-y-2">
            <label className="flex items-center justify-center w-full h-32 px-4 transition bg-white border-2 border-gray-300 border-dashed rounded-md appearance-none cursor-pointer hover:border-gray-400 focus:outline-none">
              <span className="flex flex-col items-center space-y-2">
                <FileUp className="w-6 h-6 text-gray-600" />
                <span className="font-medium text-gray-600">
                  Drop files to attach, or browse
                </span>
                <span className="text-xs text-gray-500">
                  Supported formats: JPG, PNG, GIF, WebP (Max 10MB)
                </span>
              </span>
              <input
                type="file"
                className="hidden"
                accept="image/png, image/jpeg, image/gif, image/webp"
                onChange={handleFileChange}
                multiple
              />
            </label>
            
            {fileErrors.length > 0 && (
              <div className="text-sm text-red-500">
                {fileErrors.map((error, i) => (
                  <p key={i}>{error}</p>
                ))}
              </div>
            )}
            
            {selectedFiles.length > 0 && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
                {selectedFiles.map((file, index) => (
                  <div key={index} className="relative">
                    <img 
                      src={file.preview} 
                      alt={`Preview ${index}`}
                      className="object-cover w-full h-24 rounded-md"
                    />
                    <button
                      type="button"
                      onClick={() => removeFile(index)}
                      className="absolute -top-2 -right-2 p-1 bg-red-500 rounded-full text-white"
                    >
                      <X className="w-4 h-4" />
                    </button>
                    <span className="text-xs truncate block mt-1">{file.file.name}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </FormItem>

        <div className="flex justify-end space-x-2">
          <Button type="button" variant="outline" onClick={() => navigate("/bugs")}>
            Cancel
          </Button>
          <Button type="submit">
            Submit Bug Report
          </Button>
        </div>
      </form>
    </Form>
  );
};

export default BugReportForm;
