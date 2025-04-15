import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Bug, 
  Users, 
  Settings, 
  LogOut, 
  PanelLeft, 
  BarChart3,
  Plus,
  ClipboardList,
  UserCircle
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Tables } from '@/integrations/supabase/types';

interface SidebarProps {
  collapsed?: boolean;
  onToggle?: () => void;
  userProfile?: Tables['profiles']['Row'] | null;
}

export const Sidebar = ({ 
  collapsed = false, 
  onToggle, 
  userProfile 
}: SidebarProps) => {
  const navigate = useNavigate();
  const { toast } = useToast();
  
  const [isCollapsed, setIsCollapsed] = useState(collapsed);
  
  const toggleSidebar = () => {
    setIsCollapsed(!isCollapsed);
    onToggle?.();
  };

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
      toast({
        title: "Logged out successfully",
        description: "You have been logged out of your account",
      });
      navigate('/auth');
    } catch (error) {
      console.error('Error logging out:', error);
      toast({
        variant: "destructive",
        title: "Error logging out",
        description: "Please try again",
      });
    }
  };

  return (
    <div className={cn(
      "h-screen bg-sidebar fixed left-0 top-0 z-40 flex flex-col transition-all duration-300",
      collapsed ? "w-16" : "w-64"
    )}>
      <div className="flex items-center justify-between h-16 px-4 border-b border-sidebar-border">
        <div className={cn(
          "flex items-center gap-2",
          isCollapsed && "justify-center w-full"
        )}>
          <Bug className="h-6 w-6 text-sidebar-primary" />
          {!isCollapsed && (
            <span className="font-semibold text-lg text-sidebar-foreground">NexusBug</span>
          )}
        </div>
        <Button
          variant="ghost"
          size="icon"
          className={cn(
            "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
            isCollapsed && "hidden"
          )}
          onClick={toggleSidebar}
        >
          <PanelLeft className="h-5 w-5" />
        </Button>
      </div>
      
      <div className={cn(
        "flex flex-col gap-1 p-2 overflow-y-auto flex-1",
        isCollapsed && "items-center"
      )}>
        {isCollapsed ? (
          <>
            <Button
              variant="ghost"
              size="icon"
              className="text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground mb-2"
              onClick={toggleSidebar}
            >
              <PanelLeft className="h-5 w-5" />
            </Button>
            
            <NavLink to="/dashboard" title="Dashboard"
              className={({ isActive }) => cn(
                "flex items-center justify-center h-10 w-10 rounded-md text-sidebar-foreground transition-colors",
                isActive 
                  ? "bg-sidebar-accent text-sidebar-accent-foreground" 
                  : "hover:bg-sidebar-accent/50"
              )}
            >
              <LayoutDashboard className="h-5 w-5" />
            </NavLink>
            
            <NavLink to="/bugs" title="Bugs List"
              className={({ isActive }) => cn(
                "flex items-center justify-center h-10 w-10 rounded-md text-sidebar-foreground transition-colors",
                isActive 
                  ? "bg-sidebar-accent text-sidebar-accent-foreground" 
                  : "hover:bg-sidebar-accent/50"
              )}
            >
              <Bug className="h-5 w-5" />
            </NavLink>
            
            <NavLink to="/report-bug" title="Report Bug"
              className={({ isActive }) => cn(
                "flex items-center justify-center h-10 w-10 rounded-md text-sidebar-foreground transition-colors",
                isActive 
                  ? "bg-sidebar-accent text-sidebar-accent-foreground" 
                  : "hover:bg-sidebar-accent/50"
              )}
            >
              <Plus className="h-5 w-5" />
            </NavLink>
            
            <NavLink to="/teams" title="Teams"
              className={({ isActive }) => cn(
                "flex items-center justify-center h-10 w-10 rounded-md text-sidebar-foreground transition-colors",
                isActive 
                  ? "bg-sidebar-accent text-sidebar-accent-foreground" 
                  : "hover:bg-sidebar-accent/50"
              )}
            >
              <Users className="h-5 w-5" />
            </NavLink>
            
            <NavLink to="/reports" title="Reports"
              className={({ isActive }) => cn(
                "flex items-center justify-center h-10 w-10 rounded-md text-sidebar-foreground transition-colors",
                isActive 
                  ? "bg-sidebar-accent text-sidebar-accent-foreground" 
                  : "hover:bg-sidebar-accent/50"
              )}
            >
              <BarChart3 className="h-5 w-5" />
            </NavLink>
            
            <NavLink to="/my-tasks" title="My Tasks"
              className={({ isActive }) => cn(
                "flex items-center justify-center h-10 w-10 rounded-md text-sidebar-foreground transition-colors",
                isActive 
                  ? "bg-sidebar-accent text-sidebar-accent-foreground" 
                  : "hover:bg-sidebar-accent/50"
              )}
            >
              <ClipboardList className="h-5 w-5" />
            </NavLink>
            
            <NavLink to="/settings" title="Settings"
              className={({ isActive }) => cn(
                "flex items-center justify-center h-10 w-10 rounded-md text-sidebar-foreground transition-colors",
                isActive 
                  ? "bg-sidebar-accent text-sidebar-accent-foreground" 
                  : "hover:bg-sidebar-accent/50"
              )}
            >
              <Settings className="h-5 w-5" />
            </NavLink>

            <NavLink to="/profile" title="Profile"
              className={({ isActive }) => cn(
                "flex items-center justify-center h-10 w-10 rounded-md text-sidebar-foreground transition-colors",
                isActive 
                  ? "bg-sidebar-accent text-sidebar-accent-foreground" 
                  : "hover:bg-sidebar-accent/50"
              )}
            >
              <UserCircle className="h-5 w-5" />
            </NavLink>
          </>
        ) : (
          <>
            <NavItem to="/dashboard" icon={LayoutDashboard} end>Dashboard</NavItem>
            <NavItem to="/bugs" icon={Bug}>Bugs</NavItem>
            <NavItem to="/report-bug" icon={Plus}>Report Bug</NavItem>
            <NavItem to="/teams" icon={Users}>Teams</NavItem>
            <NavItem to="/reports" icon={BarChart3}>Reports</NavItem>
            <NavItem to="/my-tasks" icon={ClipboardList}>My Tasks</NavItem>
            <NavItem to="/settings" icon={Settings}>Settings</NavItem>
            <NavItem to="/profile" icon={UserCircle}>Profile</NavItem>
          </>
        )}
      </div>
      
      <div className={cn(
        "p-4 border-t border-sidebar-border flex items-center",
        collapsed ? "justify-center" : "justify-between"
      )}>
        {!collapsed && userProfile && (
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-full bg-sidebar-accent overflow-hidden">
              {userProfile.avatar ? (
                <img 
                  src={userProfile.avatar} 
                  alt={userProfile.name} 
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="h-full w-full flex items-center justify-center bg-primary text-primary-foreground">
                  {userProfile.name.charAt(0)}
                </div>
              )}
            </div>
            <div>
              <p className="text-sm font-medium text-sidebar-foreground">{userProfile.name}</p>
              <p className="text-xs text-sidebar-foreground/70 capitalize">{userProfile.role}</p>
            </div>
          </div>
        )}
        <Button
          variant="ghost"
          size={collapsed ? "icon" : "default"}
          className="text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
          onClick={handleLogout}
        >
          <LogOut className={cn("h-5 w-5", !collapsed && "mr-2")} />
          {!collapsed && "Logout"}
        </Button>
      </div>
    </div>
  );
};

const NavItem = ({ 
  to, 
  icon: Icon, 
  children, 
  end = false 
}: { 
  to: string; 
  icon: React.ElementType; 
  children: React.ReactNode;
  end?: boolean;
}) => (
  <NavLink 
    to={to} 
    end={end}
    className={({ isActive }) => cn(
      "flex items-center gap-3 px-3 py-2 rounded-md text-sidebar-foreground transition-colors",
      isActive 
        ? "bg-sidebar-accent text-sidebar-accent-foreground" 
        : "hover:bg-sidebar-accent/50"
    )}
  >
    <Icon className="h-5 w-5" />
    <span>{children}</span>
  </NavLink>
);

export default Sidebar;
