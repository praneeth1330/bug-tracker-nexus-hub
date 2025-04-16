
import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from "@/components/ui/button";
import { ArrowRight, ArrowLeft, Bug, LayoutDashboard, FileText, LayoutList, Users, BookOpen } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useUser } from '@/hooks/use-user';
import { Tables } from '@/integrations/supabase/types';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useToast } from "@/hooks/use-toast";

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
  const tooltipRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  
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
  
  // Navigate to the current step route when tour is open or step changes
  useEffect(() => {
    if (open && steps[currentStep]?.route) {
      navigate(steps[currentStep].route as string);
    }
  }, [open, steps, currentStep, navigate]);
  
  // Position the tooltip next to the sidebar item and highlight it
  useEffect(() => {
    console.log("Current step:", currentStep, "Open:", open);
    
    if (open && steps[currentStep]?.sidebarSelector) {
      const sidebarSelector = steps[currentStep].sidebarSelector;
      console.log("Looking for sidebar element with selector:", sidebarSelector);
      
      // Use setTimeout to ensure DOM is ready
      const positionTooltip = () => {
        const sidebarItem = document.querySelector(sidebarSelector);
        console.log("Found sidebar item:", sidebarItem);
        
        if (sidebarItem && highlightRef.current && tooltipRef.current) {
          console.log("Positioning tooltip and highlight");
          
          // Make sure the sidebar is expanded
          const sidebar = document.querySelector('aside');
          if (sidebar) {
            const sidebarStyles = window.getComputedStyle(sidebar);
            // Check if sidebar is collapsed
            if (sidebarStyles.width === '64px' || sidebarStyles.width === '4rem' || sidebarStyles.width === '16px') {
              console.log("Sidebar is collapsed, attempting to expand it");
              // Expand sidebar programmatically
              const toggleButton = document.querySelector('button[aria-label="Toggle Sidebar"]') || 
                                   sidebar.querySelector('button');
              if (toggleButton) {
                toggleButton.click();
                console.log("Clicked sidebar toggle button");
                
                // Give it a moment to expand before positioning
                setTimeout(() => positionElements(sidebarItem), 300);
                return;
              }
            }
          }
          
          positionElements(sidebarItem);
        } else {
          hideElements();
          console.log("Could not find sidebar item or refs are null");
        }
      };
      
      // Initial attempt
      positionTooltip();
      
      // Try again after a short delay to ensure DOM is fully rendered
      const retryTimer = setTimeout(positionTooltip, 500);
      
      return () => {
        clearTimeout(retryTimer);
      };
    } else if (currentStep === 0) {
      // First step (welcome) is shown as a toast, hide elements
      hideElements();
    } else {
      hideElements();
    }
    
    // Clean up function
    return () => {
      const sidebarItems = document.querySelectorAll('a');
      sidebarItems.forEach(item => {
        item.classList.remove('animate-pulse');
      });
      
      hideElements();
    };
  }, [currentStep, steps, open]);
  
  // Helper function to position tooltip and highlight
  const positionElements = (sidebarItem: Element) => {
    if (!highlightRef.current || !tooltipRef.current) return;
    
    // Get position of sidebar item
    const rect = sidebarItem.getBoundingClientRect();
    
    // Create highlight effect around the sidebar element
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
    
    // Position the tooltip next to the sidebar item
    tooltipRef.current.style.position = 'fixed';
    tooltipRef.current.style.top = `${rect.top + rect.height / 2 - 80}px`;
    tooltipRef.current.style.left = `${rect.left + rect.width + 20}px`;
    tooltipRef.current.style.zIndex = '10000';
    tooltipRef.current.style.display = 'block';
    tooltipRef.current.style.opacity = '1';
    tooltipRef.current.style.visibility = 'visible';
  };
  
  // Helper function to hide elements
  const hideElements = () => {
    if (highlightRef.current) {
      highlightRef.current.style.display = 'none';
    }
    if (tooltipRef.current) {
      tooltipRef.current.style.display = 'none';
    }
  };
  
  // When there's no selector in the first step, show welcome toast instead
  useEffect(() => {
    if (open && currentStep === 0 && !steps[0].sidebarSelector) {
      console.log("Showing welcome toast for step 0");
      toast({
        title: steps[0].title,
        description: steps[0].description,
        duration: 6000,
      });
      
      // Move to the next step automatically after a delay
      const timer = setTimeout(() => {
        handleNext();
      }, 4000); // Increased from 3000 to 4000 to give users more time to read
      
      return () => clearTimeout(timer);
    }
  }, [open, currentStep, steps, toast]);

  // If there's no sidebar selector for the current step and it's not step 0, move to the next step
  useEffect(() => {
    if (open && currentStep > 0 && !steps[currentStep]?.sidebarSelector) {
      console.log("No sidebar selector for step", currentStep, "moving to next step");
      const timer = setTimeout(() => {
        handleNext();
      }, 500);
      
      return () => clearTimeout(timer);
    }
  }, [currentStep, open, steps]);

  // Welcome screen is handled via toast, no need to render anything
  if (currentStep === 0 && !steps[0].sidebarSelector) {
    console.log("Returning null for welcome step");
    return null;
  }
  
  return (
    <TooltipProvider>
      <div ref={highlightRef} aria-hidden="true" />
      <div 
        ref={tooltipRef} 
        className="fixed z-50 min-w-[320px] max-w-[400px] rounded-lg border bg-popover p-4 shadow-md animate-in fade-in-0"
      >
        <div className="flex items-center gap-2 mb-2">
          {steps[currentStep].icon}
          <h3 className="font-semibold text-lg">{steps[currentStep].title}</h3>
        </div>
        <p className="text-sm text-muted-foreground mb-1">Step {currentStep + 1} of {steps.length}</p>
        <div className="my-2">
          <p>{steps[currentStep].description}</p>
        </div>
        <div className="flex justify-between items-center mt-4">
          <Button
            variant="outline"
            size="sm"
            onClick={handleSkip}
          >
            Skip Tour
          </Button>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handlePrevious}
              disabled={currentStep === 0}
              className={cn(currentStep === 0 && "invisible")}
            >
              <ArrowLeft className="mr-1 h-4 w-4" />
              Previous
            </Button>
            <Button 
              size="sm"
              onClick={handleNext}
            >
              {currentStep < steps.length - 1 ? (
                <>
                  Next
                  <ArrowRight className="ml-1 h-4 w-4" />
                </>
              ) : (
                'Finish'
              )}
            </Button>
          </div>
        </div>
      </div>
    </TooltipProvider>
  );
};

export default AppTour;
