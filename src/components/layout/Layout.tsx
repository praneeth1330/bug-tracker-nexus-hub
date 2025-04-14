
import { useState, useEffect } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

interface LayoutProps {
  children?: React.ReactNode;
}

const Layout = ({ children }: LayoutProps) => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [pageTitle, setPageTitle] = useState('Dashboard');
  const location = useLocation();
  const navigate = useNavigate();
  const { toast } = useToast();
  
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
  
  return (
    <div className="min-h-screen flex bg-background">
      <Sidebar collapsed={sidebarCollapsed} onToggle={handleToggleSidebar} />
      
      <div className={cn(
        "flex-1 flex flex-col transition-all duration-300",
        sidebarCollapsed ? "ml-16" : "ml-64"
      )}>
        <Header title={pageTitle} />
        
        <main className="flex-1 p-6 overflow-auto">
          {children || <Outlet />}
        </main>
      </div>
    </div>
  );
};

export default Layout;
