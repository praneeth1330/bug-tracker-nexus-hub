import { useState, useEffect, ReactNode } from 'react';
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

type ExtendedUserSettings = Tables<'user_settings'> & {
  login_count?: number;
};

const Layout = ({ children }: LayoutProps) => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [pageTitle, setPageTitle] = useState('Dashboard');
  const [userProfile, setUserProfile] = useState<Tables<'profiles'> | null>(null);
  const [userSettings, setUserSettings] = useState<ExtendedUserSettings | null>(null);
  const [showTour, setShowTour] = useState(false);
  const [loading, setLoading] = useState(true);
  const location = useLocation();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { settings } = useSettings();
  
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
          } else {
            console.error('Error fetching profile:', error);
            throw error;
          }
        } else {
          setUserProfile(profile);
        }

        try {
          const { data: userSettingsData, error: settingsError } = await supabase
            .from('user_settings')
            .select('*')
            .eq('user_id', session.user.id)
            .maybeSingle();

          if (settingsError) {
            if (settingsError.code === 'PGRST116') {
              const { data: newSettings, error: createSettingsError } = await supabase
                .from('user_settings')
                .insert({
                  user_id: session.user.id
                })
                .select()
                .single();

              if (createSettingsError) {
                console.error('Error creating user settings:', createSettingsError);
              } else {
                setUserSettings({ 
                  ...newSettings, 
                  login_count: 1 
                });
                setShowTour(true);
                
                await supabase
                  .from('user_settings')
                  .update({ login_count: 1 })
                  .eq('user_id', session.user.id)
                  .then(() => {
                    console.log('Login count updated successfully');
                  })
                  .catch(error => {
                    console.error('Error updating login count:', error);
                  });
              }
            } else {
              console.error('Error fetching user settings:', settingsError);
            }
          } else if (userSettingsData) {
            const loginCount = userSettingsData.login_count || 0;
            setUserSettings({ 
              ...userSettingsData, 
              login_count: loginCount 
            });
            
            if (loginCount < 3) {
              setShowTour(true);
              
              await supabase
                .from('user_settings')
                .update({ login_count: loginCount + 1 })
                .eq('user_id', session.user.id)
                .then(() => {
                  console.log('Login count incremented successfully');
                })
                .catch(error => {
                  console.error('Error incrementing login count:', error);
                });
            }
          }
        } catch (settingsError) {
          console.error('Error handling user settings:', settingsError);
        }
      } catch (error) {
        console.error('Session check error:', error);
      } finally {
        setLoading(false);
      }
    };
    
    checkSession();
  }, [navigate]);
  
  const handleToggleSidebar = () => {
    setSidebarCollapsed(!sidebarCollapsed);
  };
  
  const handleTourComplete = () => {
    setShowTour(false);
  };
  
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
    else if (path.startsWith('/bugs/')) setPageTitle('Bug Details');
    else setPageTitle('NexusBug');
  }, [location]);
  
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
      </div>
    );
  }
  
  return (
    <div className="min-h-screen flex bg-background">
      <Sidebar 
        collapsed={sidebarCollapsed} 
        onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} 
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
        <AppTour userSettings={userSettings} onComplete={() => setShowTour(false)} />
      )}
    </div>
  );
};

export default Layout;
