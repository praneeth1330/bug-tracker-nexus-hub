
import React, { useState, useEffect, useRef, useCallback } from 'react';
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
  const stepChangeTimerRef = useRef<NodeJS.Timeout | null>(null);
  const [hasShownWelcome, setHasShownWelcome] = useState(false);
  
  const getDeveloperSteps = useCallback((): TourStep[] => [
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
  ], []);
  
  const getQASteps = useCallback((): TourStep[] => [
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
  ], [getDeveloperSteps]);
  
  const getLeadSteps = useCallback((): TourStep[] => [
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
  ], [getDeveloperSteps]);
  
  const getAdminSteps = useCallback((): TourStep[] => getLeadSteps(), [getLeadSteps]); // Admin sees same tour as lead
  
  const getTourSteps = useCallback(() => {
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
  }, [profile?.role, getQASteps, getLeadSteps, getAdminSteps, getDeveloperSteps]);
  
  // Memoize steps to prevent unnecessary recalculations
  const steps = React.useMemo(() => getTourSteps(), [getTourSteps]);
  
  const handleNext = useCallback(() => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(prev => prev + 1);
      if (steps[currentStep + 1]?.route) {
        navigate(steps[currentStep + 1].route as string);
      }
    } else {
      handleComplete();
    }
  }, [currentStep, steps, navigate]);
  
  const handlePrevious = useCallback(() => {
    if (currentStep > 0) {
      setCurrentStep(prev => prev - 1);
      if (steps[currentStep - 1]?.route) {
        navigate(steps[currentStep - 1].route as string);
      }
    }
  }, [currentStep, steps, navigate]);
  
  const handleComplete = useCallback(() => {
    setOpen(false);
    onComplete();
    console.log('Tour completed');
    
    // Clear any pending timers
    if (stepChangeTimerRef.current) {
      clearTimeout(stepChangeTimerRef.current);
      stepChangeTimerRef.current = null;
    }
  }, [onComplete]);
  
  const handleSkip = useCallback(() => {
    handleComplete();
  }, [handleComplete]);
  
  // Navigate to the current step route when tour is open or step changes
  useEffect(() => {
    if (open && steps[currentStep]?.route) {
      navigate(steps[currentStep].route as string);
    }
  }, [open, steps, currentStep, navigate]);

  // Show welcome toast for the first step only once
  useEffect(() => {
    if (open && currentStep === 0 && !hasShownWelcome) {
      console.log("Showing welcome toast for step 0");
      toast({
        title: steps[0].title,
        description: steps[0].description,
        duration: 8000, // Increased duration to give more time to read
      });
      
      setHasShownWelcome(true);
      
      // Move to the next step automatically after a delay
      const timer = setTimeout(() => {
        if (open) {
          console.log("Moving from welcome to step 1");
          handleNext();
        }
      }, 7000);
      
      return () => clearTimeout(timer);
    }
  }, [open, currentStep, steps, toast, handleNext, hasShownWelcome]);
  
  // Position the tooltip next to the sidebar item and highlight it
  const positionElements = useCallback((sidebarItem: Element) => {
    if (!highlightRef.current || !tooltipRef.current) {
      console.log("Refs not available for positioning");
      return;
    }
    
    // Get position of sidebar item
    const rect = sidebarItem.getBoundingClientRect();
    console.log("Sidebar item position:", rect);
    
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
    
    // Animate the sidebar item - FIX: Use classList instead of direct access
    sidebarItem.classList.add('animate-pulse');
    
    // Position the tooltip next to the sidebar item
    tooltipRef.current.style.position = 'fixed';
    tooltipRef.current.style.top = `${rect.top + rect.height / 2 - 80}px`;
    tooltipRef.current.style.left = `${rect.left + rect.width + 20}px`;
    tooltipRef.current.style.zIndex = '10000';
    tooltipRef.current.style.display = 'block';
    tooltipRef.current.style.opacity = '1';
    tooltipRef.current.style.visibility = 'visible';
    
    console.log("Positioned tooltip and highlight");
  }, []);
  
  // Helper function to hide elements
  const hideElements = useCallback(() => {
    if (highlightRef.current) {
      highlightRef.current.style.display = 'none';
    }
    if (tooltipRef.current) {
      tooltipRef.current.style.display = 'none';
    }
  }, []);
  
  // Force show tooltip for current step if it's not welcome
  useEffect(() => {
    // Clean up any previous timers
    if (stepChangeTimerRef.current) {
      clearTimeout(stepChangeTimerRef.current);
    }
    
    // Skip step 0 (welcome) handling as it's handled separately
    if (open && currentStep > 0 && steps[currentStep]?.sidebarSelector) {
      const sidebarSelector = steps[currentStep].sidebarSelector;
      console.log(`Looking for sidebar element with selector: ${sidebarSelector} for step ${currentStep}`);
      
      // Use a delay to ensure the DOM is ready and route navigation has completed
      const showTooltip = () => {
        const sidebarItem = document.querySelector(sidebarSelector);
        console.log("Found sidebar item:", sidebarItem);
        
        if (sidebarItem) {
          // Make sure sidebar is expanded before showing tooltip
          const sidebar = document.querySelector('aside');
          if (sidebar) {
            const sidebarStyles = window.getComputedStyle(sidebar);
            const isCollapsed = sidebarStyles.width === '64px' || sidebarStyles.width === '4rem' || sidebarStyles.width === '16px';
            
            if (isCollapsed) {
              console.log("Sidebar is collapsed, will try to expand it");
              const toggleButton = sidebar.querySelector('button[aria-label="Toggle Sidebar"]') || 
                                  sidebar.querySelector('button');
              
              if (toggleButton) {
                console.log("Found sidebar toggle button");
                // FIX: Use standard DOM methods instead of click() method
                toggleButton.dispatchEvent(new MouseEvent('click', {
                  bubbles: true,
                  cancelable: true,
                  view: window
                }));
                
                // Try again after sidebar expansion animation completes
                setTimeout(() => {
                  const updatedSidebarItem = document.querySelector(sidebarSelector);
                  if (updatedSidebarItem) {
                    positionElements(updatedSidebarItem);
                  } else {
                    console.warn("Still can't find sidebar item after expand");
                  }
                }, 500);
                return;
              }
            }
          }
          
          // Position the tooltip and highlight
          positionElements(sidebarItem);
        } else {
          console.warn(`Could not find sidebar item with selector ${sidebarSelector}`);
          hideElements();
          
          // If we can't find the item, try again a few times
          if (!stepChangeTimerRef.current) {
            let attempts = 0;
            const maxAttempts = 5;
            
            const retryInterval = setInterval(() => {
              attempts++;
              console.log(`Retry attempt ${attempts} for selector ${sidebarSelector}`);
              
              const retryItem = document.querySelector(sidebarSelector);
              if (retryItem) {
                console.log("Found sidebar item on retry");
                positionElements(retryItem);
                clearInterval(retryInterval);
              } else if (attempts >= maxAttempts) {
                console.warn(`Failed to find sidebar item after ${maxAttempts} attempts`);
                clearInterval(retryInterval);
              }
            }, 800);
            
            stepChangeTimerRef.current = setTimeout(() => {
              clearInterval(retryInterval);
            }, maxAttempts * 800 + 100);
          }
        }
      };
      
      // Initial attempt with a delay to allow route navigation to complete
      const initialTimer = setTimeout(showTooltip, 500);
      
      return () => {
        clearTimeout(initialTimer);
        if (stepChangeTimerRef.current) {
          clearTimeout(stepChangeTimerRef.current);
          stepChangeTimerRef.current = null;
        }
        
        // Clean up any pulse animations
        document.querySelectorAll('a').forEach(item => {
          item.classList.remove('animate-pulse');
        });
      };
    } else if (currentStep === 0 || !steps[currentStep]?.sidebarSelector) {
      // Hide elements for welcome step or steps without sidebar selectors
      hideElements();
    }
  }, [currentStep, steps, open, hideElements, positionElements]);

  // If there's no sidebar selector for the current step and it's not step 0, move to the next step
  useEffect(() => {
    // Skip this effect for step 0 (welcome) as it's handled separately
    if (open && currentStep > 0 && !steps[currentStep]?.sidebarSelector) {
      console.log(`Step ${currentStep} has no sidebar selector, moving to next step`);
      
      const timer = setTimeout(() => {
        if (open) {
          handleNext();
        }
      }, 1000);
      
      return () => clearTimeout(timer);
    }
  }, [currentStep, open, steps, handleNext]);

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

export default React.memo(AppTour);
