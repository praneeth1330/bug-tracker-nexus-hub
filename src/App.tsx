
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Layout from "./components/layout/Layout";
import Index from "./pages/Index";
import Dashboard from "./pages/Dashboard";
import Bugs from "./pages/Bugs";
import ReportBug from "./pages/ReportBug";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route element={<Layout />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/bugs" element={<Bugs />} />
            <Route path="/report-bug" element={<ReportBug />} />
            {/* These routes are placeholders for future implementation */}
            <Route path="/teams" element={<div className="p-6">Teams page (coming soon)</div>} />
            <Route path="/reports" element={<div className="p-6">Reports page (coming soon)</div>} />
            <Route path="/my-tasks" element={<div className="p-6">My Tasks page (coming soon)</div>} />
            <Route path="/settings" element={<div className="p-6">Settings page (coming soon)</div>} />
          </Route>
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
