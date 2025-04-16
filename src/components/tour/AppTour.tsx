
import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ArrowRight, ArrowLeft, Bug, LayoutDashboard, FileText, LayoutList, Users, BookOpen } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useUser } from '@/hooks/use-user';
import { Tables } from '@/integrations/supabase/types';

interface TourStep {
  title: string;
  description: string;
  icon?: React.ReactNode;
  route?: string;
  sidebarSelector?: string; // Element selector to highlight in the sidebar
}

interface AppTourProps {
  userSettings: Tables<'user_settings'>;
  onComplete: () => void;
}

const AppTour: React.FC<AppTourProps> = ({ userSettings, onComplete }) => {
  const [open, setOpen] = useState(true);
  const [currentStep, setCurrentStep] = useState(0);
  const { profile } = useUser();
  const navigate = useNavigate();
  const highlightRef = useRef<HTMLDivElement>(null);
  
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
      sidebarSelector: "a[href='/dashboard']",
    },
    {
      title: "Bug List",
      description: "View all bugs in the system, filter by status, priority, or assignment. As a developer, you can assign bugs to yourself.",
      icon: <Bug className="h-8 w-8 text-primary" />,
      route: "/bugs",
      sidebarSelector: "a[href='/bugs']",
    },
    {
      title: "My Tasks",
      description: "This section shows bugs specifically assigned to you. Focus on your work without distraction.",
      icon: <LayoutList className="h-8 w-8 text-primary" />,
      route: "/my-tasks",
      sidebarSelector: "a[href='/my-tasks']",
    },
    {
      title: "Documentation",
      description: "Visit the documentation page anytime to learn more about how to use NexusBug and understand the role-based permissions.",
      icon: <BookOpen className="h-8 w-8 text-primary" />,
      route: "/documentation",
      sidebarSelector: "a[href='/documentation']",
    }
  ];
  
  const getQASteps = (): TourStep[] => [
    ...getDeveloperSteps().slice(0, 1),
    {
      title: "Dashboard",
      description: "Your dashboard shows an overview of bug statuses and recent activity. As QA, you'll be focused on reporting and verifying bug fixes.",
      icon: <LayoutDashboard className="h-8 w-8 text-primary" />,
      route: "/dashboard",
      sidebarSelector: "a[href='/dashboard']",
    },
    {
      title: "Report Bug",
      description: "As QA, you can create detailed bug reports with screenshots, steps to reproduce, and expected results.",
      icon: <FileText className="h-8 w-8 text-primary" />,
      route: "/report-bug",
      sidebarSelector: "a[href='/report-bug']",
    },
    {
      title: "Bug List",
      description: "Review all bugs in the system. As QA, you can close bugs once you've verified the fix is working.",
      icon: <Bug className="h-8 w-8 text-primary" />,
      route: "/bugs",
      sidebarSelector: "a[href='/bugs']",
    },
    {
      title: "Documentation",
      description: "Visit the documentation page anytime to learn more about how to use NexusBug and understand the role-based permissions.",
      icon: <BookOpen className="h-8 w-8 text-primary" />,
      route: "/documentation",
      sidebarSelector: "a[href='/documentation']",
    }
  ];
  
  const getLeadSteps = (): TourStep[] => [
    ...getDeveloperSteps().slice(0, 1),
    {
      title: "Dashboard",
      description: "Your dashboard provides a complete overview of all bug tracking activities. As a lead, you have enhanced permissions.",
      icon: <LayoutDashboard className="h-8 w-8 text-primary" />,
      route: "/dashboard",
      sidebarSelector: "a[href='/dashboard']",
    },
    {
      title: "Bug Management",
      description: "As a lead, you can assign bugs to any team member, change status, and manage priorities.",
      icon: <Bug className="h-8 w-8 text-primary" />,
      route: "/bugs",
      sidebarSelector: "a[href='/bugs']",
    },
    {
      title: "Team Management",
      description: "Manage your team members and their assignments from the Teams section.",
      icon: <Users className="h-8 w-8 text-primary" />,
      route: "/teams",
      sidebarSelector: "a[href='/teams']",
    },
    {
      title: "User Management",
      description: "As a lead, you can manage users in the system, view their profiles and activities.",
      icon: <Users className="h-8 w-8 text-primary" />,
      route: "/users",
      sidebarSelector: "a[href='/users']",
    },
    {
      title: "Documentation",
      description: "Visit the documentation page anytime to learn more about how to use NexusBug and understand the role-based permissions.",
      icon: <BookOpen className="h-8 w-8 text-primary" />,
      route: "/documentation",
      sidebarSelector: "a[href='/documentation']",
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
    
    console.log('Tour completed');
  };
  
  const handleSkip = () => {
    handleComplete();
  };
  
  useEffect(() => {
    if (open && steps[currentStep]?.route) {
      navigate(steps[currentStep].route as string);
    }
  }, [open, steps, currentStep, navigate]);
  
  // Effect to highlight sidebar elements
  useEffect(() => {
    const highlightSidebarItem = () => {
      if (open && steps[currentStep]?.sidebarSelector) {
        const sidebarItem = document.querySelector(steps[currentStep].sidebarSelector as string);
        
        if (sidebarItem && highlightRef.current) {
          // Create highlight effect around the sidebar element
          const rect = sidebarItem.getBoundingClientRect();
          
          highlightRef.current.style.position = 'fixed';
          highlightRef.current.style.top = `${rect.top - 4}px`;
          highlightRef.current.style.left = `${rect.left - 4}px`;
          highlightRef.current.style.width = `${rect.width + 8}px`;
          highlightRef.current.style.height = `${rect.height + 8}px`;
          highlightRef.current.style.borderRadius = '6px';
          highlightRef.current.style.border = '2px solid #7848FF';
          highlightRef.current.style.boxShadow = '0 0 0 4px rgba(120, 72, 255, 0.3)';
          highlightRef.current.style.zIndex = '9999';
          highlightRef.current.style.pointerEvents = 'none';
          highlightRef.current.style.display = 'block';
          
          // Animate the sidebar item
          sidebarItem.classList.add('animate-pulse');
          
          // Make sure the sidebar item is visible (expand sidebar if needed)
          const sidebar = document.querySelector('aside');
          if (sidebar) {
            const sidebarStyles = window.getComputedStyle(sidebar);
            // Check if sidebar is collapsed
            if (sidebarStyles.width === '64px' || sidebarStyles.width === '4rem') {
              // Expand sidebar programmatically
              const toggleButton = sidebar.querySelector('button');
              if (toggleButton) {
                toggleButton.click();
              }
            }
          }
          
        } else {
          if (highlightRef.current) {
            highlightRef.current.style.display = 'none';
          }
        }
      } else {
        if (highlightRef.current) {
          highlightRef.current.style.display = 'none';
        }
      }
    };
    
    highlightSidebarItem();
    
    // Clean up function
    return () => {
      const sidebarItems = document.querySelectorAll('[data-active=true]');
      sidebarItems.forEach(item => {
        item.classList.remove('animate-pulse');
      });
      
      if (highlightRef.current) {
        highlightRef.current.style.display = 'none';
      }
    };
  }, [currentStep, steps, open]);
  
  return (
    <>
      <div ref={highlightRef} aria-hidden="true" />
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
    </>
  );
};

export default AppTour;
