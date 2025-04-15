
import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Bug, CheckCircle, Clock, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";

interface StatCardProps {
  title: string;
  value: string | number;
  icon: React.ElementType;
  description?: string;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  className?: string;
  isLoading?: boolean;
}

const StatCard = ({ title, value, icon: Icon, description, trend, className, isLoading }: StatCardProps) => {
  return (
    <Card className={className}>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {title}
        </CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <Skeleton className="h-7 w-20" />
        ) : (
          <div className="text-2xl font-bold">{value}</div>
        )}
        {description && (
          <p className="text-xs text-muted-foreground mt-1">{description}</p>
        )}
        {trend && (
          <div className="flex items-center mt-1">
            <span
              className={cn(
                "text-xs font-medium",
                trend.isPositive ? "text-green-500" : "text-red-500"
              )}
            >
              {trend.isPositive ? "+" : "-"}{Math.abs(trend.value)}%
            </span>
            <span className="text-xs text-muted-foreground ml-1">from last month</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export const DashboardStats = () => {
  const [stats, setStats] = useState({
    totalBugs: 0,
    openBugs: 0,
    highPriorityBugs: 0,
    resolvedThisWeek: 0,
    avgResolutionDays: 0,
  });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        setIsLoading(true);
        
        // Get total bugs count
        const { count: totalBugs, error: totalError } = await supabase
          .from('bugs')
          .select('*', { count: 'exact', head: true });
          
        // Get open bugs count
        const { count: openBugs, error: openError } = await supabase
          .from('bugs')
          .select('*', { count: 'exact', head: true })
          .eq('status', 'open');
          
        // Get high priority bugs count
        const { count: highPriorityBugs, error: priorityError } = await supabase
          .from('bugs')
          .select('*', { count: 'exact', head: true })
          .in('priority', ['high', 'critical']);
          
        // Get bugs resolved in the last week
        const oneWeekAgo = new Date();
        oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
        
        const { count: resolvedThisWeek, error: resolvedError } = await supabase
          .from('bugs')
          .select('*', { count: 'exact', head: true })
          .eq('status', 'resolved')
          .gte('updated_at', oneWeekAgo.toISOString());
          
        // Calculate average resolution time (simplified version)
        const { data: resolvedBugs, error: avgError } = await supabase
          .from('bugs')
          .select('created_at, updated_at')
          .eq('status', 'resolved')
          .limit(50);
          
        let avgResolutionDays = 0;
        
        if (resolvedBugs && resolvedBugs.length > 0) {
          const totalDays = resolvedBugs.reduce((total, bug) => {
            const created = new Date(bug.created_at);
            const resolved = new Date(bug.updated_at);
            const diffTime = Math.abs(resolved.getTime() - created.getTime());
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
            return total + diffDays;
          }, 0);
          
          avgResolutionDays = +(totalDays / resolvedBugs.length).toFixed(1);
        }
        
        if (totalError || openError || priorityError || resolvedError || avgError) {
          console.error("Error fetching stats:", totalError || openError || priorityError || resolvedError || avgError);
        } else {
          setStats({
            totalBugs: totalBugs || 0,
            openBugs: openBugs || 0,
            highPriorityBugs: highPriorityBugs || 0,
            resolvedThisWeek: resolvedThisWeek || 0,
            avgResolutionDays,
          });
        }
      } catch (error) {
        console.error("Error fetching dashboard stats:", error);
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchStats();
  }, []);

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      <StatCard
        title="Total Bugs"
        value={stats.totalBugs}
        icon={Bug}
        trend={{ value: 12, isPositive: false }}
        isLoading={isLoading}
      />
      <StatCard
        title="Open Bugs"
        value={stats.openBugs}
        icon={AlertCircle}
        description={`${stats.highPriorityBugs} high priority`}
        className="border-l-4 border-l-orange-500"
        isLoading={isLoading}
      />
      <StatCard
        title="Resolved This Week"
        value={stats.resolvedThisWeek}
        icon={CheckCircle}
        trend={{ value: 8, isPositive: true }}
        className="border-l-4 border-l-green-500"
        isLoading={isLoading}
      />
      <StatCard
        title="Average Resolution Time"
        value={`${stats.avgResolutionDays} days`}
        icon={Clock}
        trend={{ value: 12, isPositive: true }}
        isLoading={isLoading}
      />
    </div>
  );
};

export default DashboardStats;
