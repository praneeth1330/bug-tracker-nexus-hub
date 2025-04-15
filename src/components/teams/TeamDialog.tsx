
import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

type Team = {
  id: string;
  name: string;
  description: string | null;
};

interface TeamDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  team: Team | null;
  onSuccess: () => void;
}

const formSchema = z.object({
  name: z.string().min(1, "Team name is required"),
  description: z.string().optional(),
});

const TeamDialog = ({ open, onOpenChange, team, onSuccess }: TeamDialogProps) => {
  const { toast } = useToast();
  const [submitting, setSubmitting] = useState(false);
  const isEditing = Boolean(team);
  
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: team?.name || "",
      description: team?.description || "",
    },
  });
  
  // Update form when team changes
  useEffect(() => {
    if (team) {
      form.reset({
        name: team.name,
        description: team.description || "",
      });
    } else {
      form.reset({
        name: "",
        description: "",
      });
    }
  }, [team, form]);
  
  const handleSubmit = async (values: z.infer<typeof formSchema>) => {
    setSubmitting(true);
    
    try {
      if (isEditing && team) {
        // Update existing team
        const { error } = await supabase
          .from('teams')
          .update({
            name: values.name,
            description: values.description || null
          })
          .eq('id', team.id);
          
        if (error) throw error;
        
        toast({
          title: "Team updated",
          description: `Team "${values.name}" has been updated successfully.`,
        });
      } else {
        // Create new team
        const { error } = await supabase
          .from('teams')
          .insert({
            name: values.name,
            description: values.description || null
          });
          
        if (error) throw error;
        
        toast({
          title: "Team created",
          description: `Team "${values.name}" has been created successfully.`,
        });
      }
      
      onSuccess();
      onOpenChange(false);
      form.reset();
    } catch (error) {
      console.error('Error saving team:', error);
      toast({
        title: "Error",
        description: `Failed to ${isEditing ? 'update' : 'create'} team. Please try again.`,
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };
  
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit Team" : "Create New Team"}</DialogTitle>
        </DialogHeader>
        
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4 py-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Team Name</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Enter team name"
                      disabled={submitting}
                      {...field}
                    />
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
                      placeholder="Enter team description"
                      rows={3}
                      disabled={submitting}
                      {...field}
                      value={field.value || ""}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <DialogFooter className="pt-4">
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => onOpenChange(false)}
                disabled={submitting}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {isEditing ? "Updating..." : "Creating..."}
                  </>
                ) : (
                  isEditing ? "Update Team" : "Create Team"
                )}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};

export default TeamDialog;
