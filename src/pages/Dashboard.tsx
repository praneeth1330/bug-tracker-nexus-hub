
import { useState } from "react";
import DashboardStats from "@/components/dashboard/DashboardStats";
import BugList from "@/components/bugs/BugList";
import { mockBugs } from "@/types";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const priorityData = [
  { name: "Low", value: 12, color: "#36B37E" },
  { name: "Medium", value: 24, color: "#FFB800" },
  { name: "High", value: 18, color: "#FF8B00" },
  { name: "Critical", value: 8, color: "#FF5630" },
];

const statusData = [
  { name: "Open", value: 42, color: "#9b87f5" },
  { name: "In Progress", value: 18, color: "#7848FF" },
  { name: "In Review", value: 12, color: "#FFB800" },
  { name: "Resolved", value: 24, color: "#36B37E" },
  { name: "Closed", value: 28, color: "#6B7280" },
];

const weeklyBugData = [
  { name: "Week 1", bugs: 24 },
  { name: "Week 2", bugs: 32 },
  { name: "Week 3", bugs: 18 },
  { name: "Week 4", bugs: 29 },
  { name: "Week 5", bugs: 15 },
  { name: "Week 6", bugs: 22 },
  { name: "Week 7", bugs: 28 },
  { name: "Week 8", bugs: 36 },
];

const Dashboard = () => {
  return (
    <div className="space-y-6">
      <DashboardStats />
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Bug Trends</CardTitle>
            <CardDescription>Last 8 weeks</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <div className="h-80 px-2">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weeklyBugData} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="bugs" fill="#9b87f5" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle>Bug Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="status" className="w-full">
              <TabsList className="w-full mb-4">
                <TabsTrigger value="status" className="flex-1">By Status</TabsTrigger>
                <TabsTrigger value="priority" className="flex-1">By Priority</TabsTrigger>
              </TabsList>
              <TabsContent value="status" className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statusData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    >
                      {statusData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </TabsContent>
              <TabsContent value="priority" className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={priorityData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    >
                      {priorityData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
      
      <BugList 
        bugs={mockBugs} 
        title="Recently Reported Bugs"
        description="The most recently reported bugs across all projects"
        limitRows={5}
      />
    </div>
  );
};

export default Dashboard;
