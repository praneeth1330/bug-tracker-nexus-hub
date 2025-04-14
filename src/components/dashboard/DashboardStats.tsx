
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Bug, CheckCircle, Clock, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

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
}

const StatCard = ({ title, value, icon: Icon, description, trend, className }: StatCardProps) => {
  return (
    <Card className={className}>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {title}
        </CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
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
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      <StatCard
        title="Total Bugs"
        value="124"
        icon={Bug}
        trend={{ value: 12, isPositive: false }}
      />
      <StatCard
        title="Open Bugs"
        value="42"
        icon={AlertCircle}
        description="12 high priority"
        className="border-l-4 border-l-orange-500"
      />
      <StatCard
        title="Resolved This Week"
        value="18"
        icon={CheckCircle}
        trend={{ value: 8, isPositive: true }}
        className="border-l-4 border-l-green-500"
      />
      <StatCard
        title="Average Resolution Time"
        value="3.2 days"
        icon={Clock}
        trend={{ value: 12, isPositive: true }}
      />
    </div>
  );
};

export default DashboardStats;
