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
import { AlertCircle } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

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

      return data;
    }
  });

  const handleReportBug = async (values: z.infer<typeof FormSchema>) => {
    setStatus('loading');
    try {
      const { error } = await supabase
        .from('bugs')
        .insert({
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
          reporter_id: "b5a2994c-0842-4539-b11a-9aa9449379c5",
        });

      if (error) {
        console.error("Error reporting bug:", error);
        setStatus('error');
        toast.error("Failed to report bug. Please try again.");
        return;
      }

      setStatus('success');
      toast.success("Bug reported successfully!");
      form.reset();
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
    <Card>
      <CardHeader>
        <CardTitle>Report a Bug</CardTitle>
        <CardDescription>Fill out the form below to submit a new bug report.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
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
                      className="resize-none"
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
            <Button disabled={isLoading} type="submit">
              Report Bug
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
};

export default BugReportForm;
