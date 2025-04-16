
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ArrowRight, ArrowLeft, Bug, LayoutDashboard, FileText, LayoutList, Users, BookOpen } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useUser } from '@/hooks/use-user';
import { supabase } from '@/integrations/supabase/client';
import { Tables } from '@/integrations/supabase/types';

interface TourStep {
  title: string;
  description: string;
  icon?: React.ReactNode;
  route?: string;
}

// Update UserSettings type to include login_count
type ExtendedUserSettings = Tables<'user_settings'> & {
  login_count?: number;
};

interface AppTourProps {
  userSettings: ExtendedUserSettings;
  onComplete: () => void;
}

const AppTour: React.FC<AppTourProps> = ({ userSettings, onComplete }) => {
  const [open, setOpen] = useState(true);
  const [currentStep, setCurrentStep] = useState(0);
  const { profile } = useUser();
  const navigate = useNavigate();
  
  const getDeveloperSteps = (): TourStep[] => [
    {
      title: "Welcome to NexusBug",
      description: "This guided tour will help you get started with the bug tracking system. Let's explore the key features you'll need as a developer.",
      icon: <Bug className="h-8 w-8 text-primary" />,
    },
    {
      title: "Dashboard",
      description: "Your dashboard shows an overview of bugs assigned to you and recent activity. This is your home base for tracking your tasks.",
      icon: <LayoutDashboard className="h-8 w-8 text-primary" />,
      route: "/dashboard",
    },
    {
      title: "Bug List",
      description: "View all bugs in the system, filter by status, priority, or assignment. As a developer, you can assign bugs to yourself.",
      icon: <Bug className="h-8 w-8 text-primary" />,
      route: "/bugs",
    },
    {
      title: "My Tasks",
      description: "This section shows bugs specifically assigned to you. Focus on your work without distraction.",
      icon: <LayoutList className="h-8 w-8 text-primary" />,
      route: "/my-tasks",
    },
    {
      title: "Documentation",
      description: "Visit the documentation page anytime to learn more about how to use NexusBug and understand the role-based permissions.",
      icon: <BookOpen className="h-8 w-8 text-primary" />,
      route: "/documentation",
    }
  ];
  
  const getQASteps = (): TourStep[] => [
    ...getDeveloperSteps().slice(0, 1),
    {
      title: "Dashboard",
      description: "Your dashboard shows an overview of bug statuses and recent activity. As QA, you'll be focused on reporting and verifying bug fixes.",
      icon: <LayoutDashboard className="h-8 w-8 text-primary" />,
      route: "/dashboard",
    },
    {
      title: "Report Bug",
      description: "As QA, you can create detailed bug reports with screenshots, steps to reproduce, and expected results.",
      icon: <FileText className="h-8 w-8 text-primary" />,
      route: "/report-bug",
    },
    {
      title: "Bug List",
      description: "Review all bugs in the system. As QA, you can close bugs once you've verified the fix is working.",
      icon: <Bug className="h-8 w-8 text-primary" />,
      route: "/bugs",
    },
    {
      title: "Documentation",
      description: "Visit the documentation page anytime to learn more about how to use NexusBug and understand the role-based permissions.",
      icon: <BookOpen className="h-8 w-8 text-primary" />,
      route: "/documentation",
    }
  ];
  
  const getLeadSteps = (): TourStep[] => [
    ...getDeveloperSteps().slice(0, 1),
    {
      title: "Dashboard",
      description: "Your dashboard provides a complete overview of all bug tracking activities. As a lead, you have enhanced permissions.",
      icon: <LayoutDashboard className="h-8 w-8 text-primary" />,
      route: "/dashboard",
    },
    {
      title: "Bug Management",
      description: "As a lead, you can assign bugs to any team member, change status, and manage priorities.",
      icon: <Bug className="h-8 w-8 text-primary" />,
      route: "/bugs",
    },
    {
      title: "Team Management",
      description: "Manage your team members and their assignments from the Teams section.",
      icon: <Users className="h-8 w-8 text-primary" />,
      route: "/teams",
    },
    {
      title: "User Management",
      description: "As a lead, you can manage users in the system, view their profiles and activities.",
      icon: <Users className="h-8 w-8 text-primary" />,
      route: "/users",
    },
    {
      title: "Documentation",
      description: "Visit the documentation page anytime to learn more about how to use NexusBug and understand the role-based permissions.",
      icon: <BookOpen className="h-8 w-8 text-primary" />,
      route: "/documentation",
    }
  ];
  
  const getAdminSteps = (): TourStep[] => getLeadSteps(); // Admin sees same tour as lead
  
  const getTourSteps = () => {
    switch(profile?.role) {
      case 'qa':
        return getQASteps();
      case 'lead':
        return getLeadSteps();
      case 'admin':
        return getAdminSteps();
      default:
        return getDeveloperSteps(); // Default to developer
    }
  };
  
  const steps = getTourSteps();
  
  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(prev => prev + 1);
      if (steps[currentStep + 1]?.route) {
        navigate(steps[currentStep + 1].route as string);
      }
    } else {
      handleComplete();
    }
  };
  
  const handlePrevious = () => {
    if (currentStep > 0) {
      setCurrentStep(prev => prev - 1);
      if (steps[currentStep - 1]?.route) {
        navigate(steps[currentStep - 1].route as string);
      }
    }
  };
  
  const handleComplete = async () => {
    setOpen(false);
    onComplete();
    
    if (userSettings?.id) {
      try {
        // Update login_count directly instead of using RPC
        await supabase
          .from('user_settings')
          .update({ login_count: (userSettings.login_count || 0) + 1 })
          .eq('user_id', userSettings.user_id)
          .then(() => {
            console.log('Tour completed, login count updated');
          })
          .catch(error => {
            console.error('Error updating login count:', error);
          });
      } catch (error) {
        console.error('Error updating login count:', error);
      }
    }
  };
  
  const handleSkip = () => {
    handleComplete();
  };
  
  useEffect(() => {
    if (open && steps[currentStep]?.route) {
      navigate(steps[currentStep].route as string);
    }
  }, [open, steps, currentStep, navigate]);
  
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {steps[currentStep].icon}
            <span>{steps[currentStep].title}</span>
          </DialogTitle>
          <DialogDescription>
            Step {currentStep + 1} of {steps.length}
          </DialogDescription>
        </DialogHeader>
        
        <div className="py-4">
          <Card>
            <CardContent className="pt-6">
              <p className="text-base">{steps[currentStep].description}</p>
            </CardContent>
          </Card>
        </div>
        
        <DialogFooter className="flex justify-between sm:justify-between">
          <div>
            <Button
              variant="outline"
              onClick={handleSkip}
              className="mr-2"
            >
              Skip Tour
            </Button>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={handlePrevious}
              disabled={currentStep === 0}
              className={cn(currentStep === 0 && "invisible")}
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Previous
            </Button>
            <Button onClick={handleNext}>
              {currentStep < steps.length - 1 ? (
                <>
                  Next
                  <ArrowRight className="ml-2 h-4 w-4" />
                </>
              ) : (
                'Finish'
              )}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default AppTour;
