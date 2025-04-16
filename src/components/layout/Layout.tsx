
import { useState, useEffect, ReactNode, useRef, useCallback } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Tables } from '@/integrations/supabase/types';
import { useSettings } from '@/context/SettingsContext';
import AppTour from '../tour/AppTour';

interface LayoutProps {
  children?: ReactNode;
}

const Layout = ({ children }: LayoutProps) => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [pageTitle, setPageTitle] = useState('Dashboard');
  const [userProfile, setUserProfile] = useState<Tables<'profiles'> | null>(null);
  const [userSettings, setUserSettings] = useState<Tables<'user_settings'> | null>(null);
  const [showTour, setShowTour] = useState(false);
  const [loading, setLoading] = useState(true);
  const location = useLocation();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { settings } = useSettings();
  const tourInitializedRef = useRef(false);
  const settingsLoadedRef = useRef(false);
  const tourTimerRef = useRef<NodeJS.Timeout | null>(null);
  
  // Function to fetch user settings
  const fetchUserSettings = useCallback(async (userId: string) => {
    if (settingsLoadedRef.current) return;
    
    console.log("Fetching user settings...");
    try {
      const { data: userSettingsData, error: settingsError } = await supabase
        .from('user_settings')
        .select('*')
        .eq('user_id', userId)
        .maybeSingle();

      if (settingsError) {
        console.error('Error fetching user settings:', settingsError);
        return null;
      }
      
      settingsLoadedRef.current = true;
      
      if (!userSettingsData) {
        console.log("No user settings found, creating new settings");
        try {
          // Create new settings if they don't exist
          const { data: newSettings, error: createSettingsError } = await supabase
            .from('user_settings')
            .insert({
              user_id: userId,
              login_count: 1
            })
            .select()
            .single();

          if (createSettingsError) {
            console.error('Error creating user settings:', createSettingsError);
            return null;
          }
          
          console.log('New user settings created with login_count = 1');
          setUserSettings(newSettings);
          
          // IMPORTANT: Ensure sidebar is expanded before showing tour
          setSidebarCollapsed(false);
          
          // Schedule tour to show after render is complete with longer delay for first-time users
          if (tourTimerRef.current) {
            clearTimeout(tourTimerRef.current);
          }
          
          tourTimerRef.current = setTimeout(() => {
            console.log("Showing tour for new user");
            setShowTour(true);
            tourInitializedRef.current = true;
          }, 2000); // Shorter timeout to start the tour faster
          
          return newSettings;
        } catch (error) {
          console.error('Error in settings creation:', error);
          return null;
        }
      } else {
        // Settings exist, check login count
        console.log("User settings found:", userSettingsData);
        setUserSettings(userSettingsData);
        
        const loginCount = userSettingsData.login_count || 0;
        console.log("Login count:", loginCount);
        
        if (loginCount < 3) {
          console.log("Should show tour, login count is less than 3");
          // Ensure sidebar is expanded before showing tour
          setSidebarCollapsed(false);
          
          // Schedule tour to show after render is complete with a longer delay to ensure everything is loaded
          if (tourTimerRef.current) {
            clearTimeout(tourTimerRef.current);
          }
          
          tourTimerRef.current = setTimeout(() => {
            console.log("Showing tour for returning user with login count < 3");
            setShowTour(true);
            tourInitializedRef.current = true;
          }, 2000); // Shorter timeout to start the tour faster
          
          // Increment login count
          try {
            const { error: updateError } = await supabase
              .from('user_settings')
              .update({ login_count: loginCount + 1 })
              .eq('user_id', userId);
              
            if (updateError) {
              console.error('Error updating login count:', updateError);
            } else {
              console.log(`Login count incremented to ${loginCount + 1}`);
            }
          } catch (error) {
            console.error('Error in login count update:', error);
          }
        } else {
          console.log("Not showing tour, login count is", loginCount);
        }
        
        return userSettingsData;
      }
    } catch (error) {
      console.error('Error in fetchUserSettings:', error);
      return null;
    }
  }, []);
  
  // Effect for session checking and profile loading
  useEffect(() => {
    const checkSession = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        
        if (!session) {
          navigate('/auth');
          return;
        }
        
        const { data: profile, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', session.user.id)
          .single();
          
        if (error) {
          if (error.code === 'PGRST116') {
            // User exists but no profile
            const { data: newProfile, error: createError } = await supabase
              .from('profiles')
              .insert({
                id: session.user.id,
                name: session.user.email?.split('@')[0] || 'User',
                role: 'developer'
              })
              .select()
              .single();
              
            if (createError) {
              console.error('Error creating profile:', createError);
              throw createError;
            }
            
            setUserProfile(newProfile);
            
            // Fetch user settings after profile is created
            await fetchUserSettings(session.user.id);
          } else {
            console.error('Error fetching profile:', error);
            throw error;
          }
        } else {
          setUserProfile(profile);
          
          // Fetch user settings after profile is loaded
          await fetchUserSettings(session.user.id);
        }
      } catch (error) {
        console.error('Session check error:', error);
        toast({
          title: "Error",
          description: "There was a problem loading your profile. Please try refreshing the page.",
          variant: "destructive"
        });
      } finally {
        setLoading(false);
      }
    };
    
    checkSession();
    
    // Clean up any timers when component unmounts
    return () => {
      if (tourTimerRef.current) {
        clearTimeout(tourTimerRef.current);
      }
    };
  }, [navigate, fetchUserSettings, toast]);
  
  // Effect to update page title based on route
  useEffect(() => {
    const path = location.pathname;
    if (path === '/' || path === '/dashboard') setPageTitle('Dashboard');
    else if (path === '/bugs') setPageTitle('Bugs');
    else if (path === '/report-bug') setPageTitle('Report Bug');
    else if (path === '/teams') setPageTitle('Teams');
    else if (path === '/reports') setPageTitle('Reports');
    else if (path === '/my-tasks') setPageTitle('My Tasks');
    else if (path === '/settings') setPageTitle('Settings');
    else if (path === '/profile') setPageTitle('Profile');
    else if (path === '/documentation') setPageTitle('Documentation');
    else if (path === '/users') setPageTitle('User Management');
    else if (path.startsWith('/bugs/')) setPageTitle('Bug Details');
    else setPageTitle('NexusBug');
  }, [location]);
  
  // Handle sidebar toggle with tour check
  const handleToggleSidebar = () => {
    // Don't allow collapsing sidebar during tour
    if (!showTour) {
      setSidebarCollapsed(!sidebarCollapsed);
    } else {
      toast({
        title: "Tour in progress",
        description: "Please complete or skip the tour before collapsing the sidebar",
        variant: "default"
      });
    }
  };
  
  const handleTourComplete = useCallback(() => {
    console.log("Tour completed callback in Layout");
    setShowTour(false);
    tourInitializedRef.current = false;
    toast({
      title: "Tour completed",
      description: "You can access the documentation anytime to learn more about NexusBug",
      variant: "default"
    });
  }, [toast]);
  
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
      </div>
    );
  }
  
  console.log("Rendering layout, showTour:", showTour);
  
  return (
    <div className="min-h-screen flex bg-background">
      <Sidebar 
        collapsed={sidebarCollapsed} 
        onToggle={handleToggleSidebar} 
        userProfile={userProfile}
      />
      
      <div className={cn(
        "flex-1 flex flex-col transition-all duration-300",
        sidebarCollapsed ? "ml-16" : "ml-64"
      )}>
        <Header title={pageTitle} userProfile={userProfile} />
        
        <main className={cn(
          "flex-1 overflow-auto",
          settings.compact_view ? "p-3" : "p-6"
        )}>
          {children || <Outlet />}
        </main>
      </div>
      
      {showTour && userSettings && (
        <AppTour 
          userSettings={userSettings} 
          onComplete={handleTourComplete} 
        />
      )}
    </div>
  );
};

export default Layout;
