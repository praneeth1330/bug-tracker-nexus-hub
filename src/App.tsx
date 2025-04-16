
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { SettingsProvider } from "./context/SettingsContext";
import Layout from "./components/layout/Layout";
import Index from "./pages/Index";
import Dashboard from "./pages/Dashboard";
import Bugs from "./pages/Bugs";
import ReportBug from "./pages/ReportBug";
import Teams from "./pages/Teams";
import NotFound from "./pages/NotFound";
import Profile from "./pages/Profile";
import BugView from "./pages/BugView";
import Auth from "./pages/Auth";
import Reports from "./pages/Reports";
import Settings from "./pages/Settings";
import MyTasks from "./pages/MyTasks";
import UserManagement from "./pages/UserManagement";
import Documentation from "./pages/Documentation";
import { useUser } from "./hooks/use-user";

// Authentication guard component
const ProtectedRoute = ({ 
  children, 
  adminOnly = false, 
  adminOrLeadOnly = false 
}: { 
  children: React.ReactNode, 
  adminOnly?: boolean,
  adminOrLeadOnly?: boolean 
}) => {
  const { user, profile, loading } = useUser();
  
  // Show loading or redirect while checking auth
  if (loading) {
    return <div className="flex items-center justify-center min-h-screen">Loading...</div>;
  }
  
  // No user, redirect to auth
  if (!user) {
    return <Navigate to="/auth" replace />;
  }
  
  // Admin route check
  if (adminOnly && profile?.role !== 'admin') {
    return <Navigate to="/dashboard" replace />;
  }
  
  // Admin or lead route check
  if (adminOrLeadOnly && profile?.role !== 'admin' && profile?.role !== 'lead') {
    return <Navigate to="/dashboard" replace />;
  }
  
  return <>{children}</>;
};

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <SettingsProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/auth" element={<Auth />} />
            <Route path="/" element={<Index />} />
            <Route element={<Layout />}>
              <Route path="/dashboard" element={
                <ProtectedRoute>
                  <Dashboard />
                </ProtectedRoute>
              } />
              <Route path="/bugs" element={
                <ProtectedRoute>
                  <Bugs />
                </ProtectedRoute>
              } />
              <Route path="/bugs/:bugId" element={
                <ProtectedRoute>
                  <BugView />
                </ProtectedRoute>
              } />
              <Route path="/report-bug" element={
                <ProtectedRoute>
                  <ReportBug />
                </ProtectedRoute>
              } />
              <Route path="/teams" element={
                <ProtectedRoute>
                  <Teams />
                </ProtectedRoute>
              } />
              <Route path="/reports" element={
                <ProtectedRoute>
                  <Reports />
                </ProtectedRoute>
              } />
              <Route path="/my-tasks" element={
                <ProtectedRoute>
                  <MyTasks />
                </ProtectedRoute>
              } />
              <Route path="/settings" element={
                <ProtectedRoute>
                  <Settings />
                </ProtectedRoute>
              } />
              <Route path="/profile" element={
                <ProtectedRoute>
                  <Profile />
                </ProtectedRoute>
              } />
              <Route path="/users" element={
                <ProtectedRoute adminOrLeadOnly={true}>
                  <UserManagement />
                </ProtectedRoute>
              } />
              <Route path="/documentation" element={
                <ProtectedRoute>
                  <Documentation />
                </ProtectedRoute>
              } />
            </Route>
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </SettingsProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
