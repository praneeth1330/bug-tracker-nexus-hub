
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { toast } from "sonner";
import { currentUser } from "@/types";
import { FileInput } from "./FileInput";

// Zod schema for bug report validation
const bugReportSchema = z.object({
  title: z.string().min(3, "Title must be at least 3 characters"),
  description: z.string().min(10, "Description must be at least 10 characters"),
  priority: z.enum(["low", "medium", "high", "critical"]),
  project_id: z.string().min(1, "Please select a project"),
  team_id: z.string().min(1, "Please select a team"),
  assignee_id: z.string().optional(),
  module_id: z.string().optional(),
  environment: z.string().optional(),
  steps_to_reproduce: z.string().optional(),
  expected_result: z.string().optional(),
  actual_result: z.string().optional()
});

export const BugReportForm = ({ onSubmit }: { onSubmit?: () => void }) => {
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [files, setFiles] = useState<FileList | null>(null);

  // Initialize form with react-hook-form and zod resolver
  const form = useForm<z.infer<typeof bugReportSchema>>({
    resolver: zodResolver(bugReportSchema),
    defaultValues: {
      title: "",
      description: "",
      priority: "medium",
      project_id: "",
      team_id: "",
      assignee_id: "",
      module_id: "",
      environment: "",
      steps_to_reproduce: "",
      expected_result: "",
      actual_result: ""
    }
  });

  const handleSubmit = async (data: z.infer<typeof bugReportSchema>) => {
    setIsSubmitting(true);
    try {
      // Prepare the bug data for Supabase insertion
      const bugData = {
        ...data,
        id: `BUG-${Date.now()}`, // Generate a unique ID
        reporter_id: currentUser.id,
        status: "open" as const,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      const { data: insertedBug, error } = await supabase
        .from('bugs')
        .insert(bugData)
        .select();

      if (error) {
        throw error;
      }

      // Upload files if any
      if (files && files.length > 0 && insertedBug && insertedBug.length > 0) {
        const bugId = insertedBug[0].id;
        
        for (let i = 0; i < files.length; i++) {
          const file = files[i];
          const fileExt = file.name.split('.').pop();
          const fileName = `${Date.now()}-${i}.${fileExt}`;
          const filePath = `${bugId}/${fileName}`;
          
          // Upload file to storage
          const { error: uploadError } = await supabase
            .storage
            .from('bug_attachments')
            .upload(filePath, file);
            
          if (uploadError) {
            console.error('Error uploading file:', uploadError);
            continue;
          }
          
          // Get the public URL
          const { data: urlData } = supabase
            .storage
            .from('bug_attachments')
            .getPublicUrl(filePath);
            
          // Save attachment record
          await supabase
            .from('attachments')
            .insert({
              bug_id: bugId,
              name: file.name,
              url: urlData.publicUrl,
              type: file.type,
              size: file.size
            });
        }
      }

      toast.success("Bug reported successfully!");
      onSubmit?.();
      navigate('/bugs');
    } catch (error) {
      console.error("Error reporting bug:", error);
      toast.error(`Failed to report bug: ${(error as Error).message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
        <FormField
          control={form.control}
          name="title"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Title</FormLabel>
              <FormControl>
                <Input placeholder="Enter bug title" {...field} />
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
                  placeholder="Describe the bug"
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
          name="project_id"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Project</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a project" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="project-1">Project 1</SelectItem>
                  <SelectItem value="project-2">Project 2</SelectItem>
                  <SelectItem value="project-3">Project 3</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="team_id"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Team</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a team" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="team-1">Team 1</SelectItem>
                  <SelectItem value="team-2">Team 2</SelectItem>
                  <SelectItem value="team-3">Team 3</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="module_id"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Module (Optional)</FormLabel>
              <FormControl>
                <Input placeholder="Enter module" {...field} />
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
                <Input placeholder="Enter environment" {...field} />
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
              <FormLabel>Steps to Reproduce (Optional)</FormLabel>
              <FormControl>
                <Textarea
                  placeholder="Enter steps to reproduce"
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
          name="expected_result"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Expected Result (Optional)</FormLabel>
              <FormControl>
                <Textarea
                  placeholder="Enter expected result"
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
          name="actual_result"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Actual Result (Optional)</FormLabel>
              <FormControl>
                <Textarea
                  placeholder="Enter actual result"
                  className="resize-none"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <div className="space-y-2">
          <FormLabel>Attachments</FormLabel>
          <FileInput onChange={setFiles} />
        </div>
        
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Submitting..." : "Report Bug"}
        </Button>
      </form>
    </Form>
  );
};
