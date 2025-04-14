
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Loader2 } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";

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

const TeamDialog = ({ open, onOpenChange, team, onSuccess }: TeamDialogProps) => {
  const { toast } = useToast();
  const [name, setName] = useState(team?.name || "");
  const [description, setDescription] = useState(team?.description || "");
  const [submitting, setSubmitting] = useState(false);
  
  const isEditing = Boolean(team);
  
  const resetForm = () => {
    setName(team?.name || "");
    setDescription(team?.description || "");
    setSubmitting(false);
  };
  
  // Reset form when dialog opens/closes or team changes
  const handleOpenChange = (open: boolean) => {
    if (!open) {
      resetForm();
    } else {
      setName(team?.name || "");
      setDescription(team?.description || "");
    }
    onOpenChange(open);
  };
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!name.trim()) {
      toast({
        title: "Error",
        description: "Team name is required",
        variant: "destructive",
      });
      return;
    }
    
    try {
      setSubmitting(true);
      
      if (isEditing && team) {
        // Update existing team
        const { error } = await supabase
          .from('teams')
          .update({
            name,
            description: description || null
          })
          .eq('id', team.id);
          
        if (error) throw error;
        
        toast({
          title: "Team updated",
          description: `Team "${name}" has been updated successfully.`,
        });
      } else {
        // Create new team
        const { error } = await supabase
          .from('teams')
          .insert({
            name,
            description: description || null
          });
          
        if (error) throw error;
        
        toast({
          title: "Team created",
          description: `Team "${name}" has been created successfully.`,
        });
      }
      
      onSuccess();
      onOpenChange(false);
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
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit Team" : "Create New Team"}</DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="name">Team Name *</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter team name"
              required
              disabled={submitting}
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Enter team description"
              rows={3}
              disabled={submitting}
            />
          </div>
          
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
      </DialogContent>
    </Dialog>
  );
};

export default TeamDialog;
