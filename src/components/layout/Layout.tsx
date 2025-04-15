
import { useState, useEffect, ReactNode } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Tables } from '@/integrations/supabase/types';
import { useSettings } from '@/context/SettingsContext';

interface LayoutProps {
  children?: ReactNode;
}

const Layout = ({ children }: LayoutProps) => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [pageTitle, setPageTitle] = useState('Dashboard');
  const [userProfile, setUserProfile] = useState<Tables<'profiles'> | null>(null);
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
          // If profile doesn't exist, create one
          if (error.code === 'PGRST116') {
            const { data: newProfile, error: createError } = await supabase
              .from('profiles')
              .insert({
                id: session.user.id,
                name: session.user.email?.split('@')[0] || 'User',
                role: 'developer' // Default role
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
    </div>
  );
};

export default Layout;
