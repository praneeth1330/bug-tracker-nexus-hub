
import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  Bug, 
  LayoutDashboard, 
  LayoutList, 
  Users, 
  Settings, 
  FileText,
  UserCog,
  BookOpen
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Tables } from '@/integrations/supabase/types';

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
  userProfile: Tables<'profiles'> | null;
}

const Sidebar: React.FC<SidebarProps> = ({ collapsed, onToggle, userProfile }) => {
  const location = useLocation();
  const isAdmin = userProfile?.role === 'admin';
  const isAdminOrLead = userProfile?.role === 'admin' || userProfile?.role === 'lead';

  return (
    <aside
      className={cn(
        "fixed left-0 top-0 z-50 flex h-full flex-col bg-secondary border-r border-r-muted/50 shadow-md transition-all duration-300",
        collapsed ? "w-16" : "w-64"
      )}
    >
      <div className="flex-1 overflow-y-auto py-4 px-3">
        <Link to="/" className="mb-8 flex items-center space-x-2 px-4">
          <div className="h-8 w-8 rounded-md bg-muted">
            <Bug className="h-5 w-5 p-1" />
          </div>
          <span className={cn("font-bold", collapsed ? "hidden" : "block")}>
            NexusBug
          </span>
        </Link>
        
        <ul className="space-y-2 font-medium">
          <li>
            <Link
              to="/dashboard"
              className={cn(
                "flex items-center space-x-3 rounded-md p-2 text-sm hover:bg-accent hover:text-accent-foreground",
                location.pathname === '/dashboard' || location.pathname === '/' ? 'bg-accent text-accent-foreground' : 'text-muted-foreground'
              )}
            >
              <LayoutDashboard className="h-4 w-4" />
              <span className={collapsed ? "hidden" : "block"}>Dashboard</span>
            </Link>
          </li>
          <li>
            <Link
              to="/bugs"
              className={cn(
                "flex items-center space-x-3 rounded-md p-2 text-sm hover:bg-accent hover:text-accent-foreground",
                location.pathname === '/bugs' || location.pathname.startsWith('/bugs/') ? 'bg-accent text-accent-foreground' : 'text-muted-foreground'
              )}
            >
              <Bug className="h-4 w-4" />
              <span className={collapsed ? "hidden" : "block"}>Bugs</span>
            </Link>
          </li>
          <li>
            <Link
              to="/report-bug"
              className={cn(
                "flex items-center space-x-3 rounded-md p-2 text-sm hover:bg-accent hover:text-accent-foreground",
                location.pathname === '/report-bug' ? 'bg-accent text-accent-foreground' : 'text-muted-foreground'
              )}
            >
              <FileText className="h-4 w-4" />
              <span className={collapsed ? "hidden" : "block"}>Report Bug</span>
            </Link>
          </li>
          <li>
            <Link
              to="/my-tasks"
              className={cn(
                "flex items-center space-x-3 rounded-md p-2 text-sm hover:bg-accent hover:text-accent-foreground",
                location.pathname === '/my-tasks' ? 'bg-accent text-accent-foreground' : 'text-muted-foreground'
              )}
            >
              <LayoutList className="h-4 w-4" />
              <span className={collapsed ? "hidden" : "block"}>My Tasks</span>
            </Link>
          </li>
          <li>
            <Link
              to="/teams"
              className={cn(
                "flex items-center space-x-3 rounded-md p-2 text-sm hover:bg-accent hover:text-accent-foreground",
                location.pathname === '/teams' ? 'bg-accent text-accent-foreground' : 'text-muted-foreground'
              )}
            >
              <Users className="h-4 w-4" />
              <span className={collapsed ? "hidden" : "block"}>Teams</span>
            </Link>
          </li>
          <li>
            <Link
              to="/reports"
              className={cn(
                "flex items-center space-x-3 rounded-md p-2 text-sm hover:bg-accent hover:text-accent-foreground",
                location.pathname === '/reports' ? 'bg-accent text-accent-foreground' : 'text-muted-foreground'
              )}
            >
              <FileText className="h-4 w-4" />
              <span className={collapsed ? "hidden" : "block"}>Reports</span>
            </Link>
          </li>
          <li>
            <Link
              to="/documentation"
              className={cn(
                "flex items-center space-x-3 rounded-md p-2 text-sm hover:bg-accent hover:text-accent-foreground",
                location.pathname === '/documentation' ? 'bg-accent text-accent-foreground' : 'text-muted-foreground'
              )}
            >
              <BookOpen className="h-4 w-4" />
              <span className={collapsed ? "hidden" : "block"}>Documentation</span>
            </Link>
          </li>
          
          {isAdminOrLead && (
            <li>
              <Link
                to="/users"
                className={cn(
                  "flex items-center space-x-3 rounded-md p-2 text-sm hover:bg-accent hover:text-accent-foreground",
                  location.pathname === '/users' ? 'bg-accent text-accent-foreground' : 'text-muted-foreground'
                )}
              >
                <UserCog className="h-4 w-4" />
                <span className={collapsed ? "hidden" : "block"}>User Management</span>
              </Link>
            </li>
          )}
          
          <li>
            <Link
              to="/settings"
              className={cn(
                "flex items-center space-x-3 rounded-md p-2 text-sm hover:bg-accent hover:text-accent-foreground",
                location.pathname === '/settings' ? 'bg-accent text-accent-foreground' : 'text-muted-foreground'
              )}
            >
              <Settings className="h-4 w-4" />
              <span className={collapsed ? "hidden" : "block"}>Settings</span>
            </Link>
          </li>
        </ul>
      </div>
      
      <div className="border-t border-t-muted p-3">
        <button
          onClick={onToggle}
          className="flex items-center justify-center rounded-md p-2 text-muted-foreground hover:bg-accent hover:text-accent-foreground"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-4 w-4"
          >
            <path d="M3 9h18v2H3V9m0 5h12v2H3v-2m0 5h18v2H3v-2" />
          </svg>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
