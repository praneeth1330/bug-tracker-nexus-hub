
import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';

const Documentation = () => {
  const [activeTab, setActiveTab] = useState("overview");
  
  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex flex-col">
        <h1 className="text-3xl font-bold tracking-tight">Documentation</h1>
        <p className="text-muted-foreground">Learn how to use NexusBug based on your role.</p>
      </div>

      <Tabs defaultValue="overview" value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid grid-cols-5 w-full max-w-4xl">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="developer">Developer</TabsTrigger>
          <TabsTrigger value="qa">QA</TabsTrigger>
          <TabsTrigger value="lead">Lead</TabsTrigger>
          <TabsTrigger value="admin">Admin</TabsTrigger>
        </TabsList>
        
        <TabsContent value="overview" className="space-y-6 mt-6">
          <Card>
            <CardHeader>
              <CardTitle>NexusBug - Bug Tracking System</CardTitle>
              <CardDescription>
                A comprehensive bug tracking system for software development teams
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <h3 className="text-lg font-medium">Welcome to NexusBug</h3>
              <p>
                NexusBug is a comprehensive bug tracking system designed to help software development teams 
                efficiently track, manage, and resolve bugs in their applications. The system is designed 
                with role-based permissions to streamline the workflow between developers, QA testers, 
                team leads, and administrators.
              </p>
              
              <h3 className="text-lg font-medium mt-4">Key Features</h3>
              <ul className="list-disc pl-6 space-y-2">
                <li>Detailed bug reporting with screenshots and annotations</li>
                <li>Role-based permissions system</li>
                <li>Bug assignment and status tracking</li>
                <li>Comment system for team communication</li>
                <li>Dashboard with analytics and metrics</li>
                <li>Team management and organization</li>
                <li>User-specific task views</li>
              </ul>
              
              <h3 className="text-lg font-medium mt-4">Roles Overview</h3>
              <div className="space-y-2">
                <p><strong>Developer:</strong> Can be assigned bugs, update bug status (except closing or reopening), and can only self-assign bugs.</p>
                <p><strong>QA:</strong> Can report bugs, assign bugs to any user, close bugs, but cannot reopen bugs.</p>
                <p><strong>Lead:</strong> Can perform all bug management operations including bug status changes and assignments.</p>
                <p><strong>Admin:</strong> Has full system access, including user management, team configuration, and all bug operations.</p>
              </div>
              
              <p className="mt-4">
                Select your role from the tabs above to learn more about your specific permissions and workflows.
              </p>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="developer" className="space-y-6 mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Developer Documentation</CardTitle>
              <CardDescription>
                Guidelines for developers using NexusBug
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <h3 className="text-lg font-medium">Developer Permissions</h3>
              <ul className="list-disc pl-6 space-y-1">
                <li>View all bugs in the system</li>
                <li>Assign bugs to yourself only</li>
                <li>Update bug status to "in progress" or "resolved"</li>
                <li><strong>Cannot</strong> close or reopen bugs</li>
                <li>Add comments to bug reports</li>
                <li>Track assigned bugs in "My Tasks" section</li>
              </ul>
              
              <h3 className="text-lg font-medium mt-4">Developer Workflow</h3>
              
              <h4 className="font-medium mt-2">1. Viewing Assigned Bugs</h4>
              <p>Access your assigned bugs through the "My Tasks" section in the sidebar. This view shows all bugs specifically assigned to you.</p>
              
              <h4 className="font-medium mt-2">2. Self-Assigning Bugs</h4>
              <p>To assign a bug to yourself:</p>
              <ul className="list-disc pl-6">
                <li>Navigate to the bug list or bug detail page</li>
                <li>Click the "Assign to me" button</li>
              </ul>
              <p>Note: As a developer, you can only assign bugs to yourself, not to other team members.</p>
              
              <h4 className="font-medium mt-2">3. Updating Bug Status</h4>
              <p>You can update a bug to the following statuses:</p>
              <ul className="list-disc pl-6">
                <li>"In Progress" - when you start working on the bug</li>
                <li>"Resolved" - when you believe you've fixed the issue</li>
              </ul>
              <p>Note: You cannot set a bug status to "Closed" or "Reopened" as these actions are reserved for QA, Lead, or Admin roles.</p>
              
              <h4 className="font-medium mt-2">4. Adding Comments</h4>
              <p>Use the comment section at the bottom of the bug detail page to communicate about the bug with team members.</p>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="qa" className="space-y-6 mt-6">
          <Card>
            <CardHeader>
              <CardTitle>QA Documentation</CardTitle>
              <CardDescription>
                Guidelines for QA testers using NexusBug
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <h3 className="text-lg font-medium">QA Permissions</h3>
              <ul className="list-disc pl-6 space-y-1">
                <li>Report new bugs with detailed information</li>
                <li>Assign bugs to any team member</li>
                <li>Update bug status, including closing bugs</li>
                <li><strong>Cannot</strong> reopen bugs (reserved for Leads and Admins)</li>
                <li>Add comments and follow up on bug reports</li>
              </ul>
              
              <h3 className="text-lg font-medium mt-4">QA Workflow</h3>
              
              <h4 className="font-medium mt-2">1. Reporting Bugs</h4>
              <p>To report a new bug:</p>
              <ul className="list-disc pl-6">
                <li>Navigate to the "Report Bug" section in the sidebar</li>
                <li>Fill in the bug details including title, description, severity, and priority</li>
                <li>Add screenshots or screen recordings if applicable</li>
                <li>Use the annotation tool to mark specific areas in screenshots</li>
                <li>Submit the bug report</li>
              </ul>
              
              <h4 className="font-medium mt-2">2. Assigning Bugs</h4>
              <p>As QA, you can assign bugs to any team member:</p>
              <ul className="list-disc pl-6">
                <li>From the bug detail page, click the "Assign" button</li>
                <li>Select a team member from the dropdown</li>
              </ul>
              
              <h4 className="font-medium mt-2">3. Closing Bugs</h4>
              <p>Once a developer has marked a bug as "Resolved", you can verify the fix and close the bug:</p>
              <ul className="list-disc pl-6">
                <li>Test the reported issue to confirm it's fixed</li>
                <li>If resolved, change the bug status to "Closed"</li>
                <li>If not resolved, add a comment explaining the issue and change status back to "Open"</li>
              </ul>
              <p>Note: QA cannot reopen bugs that have been closed. This requires Lead or Admin permission.</p>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="lead" className="space-y-6 mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Team Lead Documentation</CardTitle>
              <CardDescription>
                Guidelines for team leads using NexusBug
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <h3 className="text-lg font-medium">Team Lead Permissions</h3>
              <ul className="list-disc pl-6 space-y-1">
                <li>Access to all bug management features</li>
                <li>Can assign bugs to any team member</li>
                <li>Full control over bug status changes (including reopening closed bugs)</li>
                <li>Access to team management features</li>
                <li>Access to reports and analytics</li>
                <li>User management access</li>
              </ul>
              
              <h3 className="text-lg font-medium mt-4">Team Lead Workflow</h3>
              
              <h4 className="font-medium mt-2">1. Team Management</h4>
              <p>As a team lead, you can manage team structure:</p>
              <ul className="list-disc pl-6">
                <li>Navigate to the "Teams" section in the sidebar</li>
                <li>Create new teams or modify existing ones</li>
                <li>Add or remove team members</li>
              </ul>
              
              <h4 className="font-medium mt-2">2. Bug Management</h4>
              <p>You have full control over bug status management:</p>
              <ul className="list-disc pl-6">
                <li>Change bug status to any state (Open, In Progress, Resolved, Closed, or Reopened)</li>
                <li>Reassign bugs between team members as needed</li>
                <li>Prioritize bugs based on team capacity and project needs</li>
              </ul>
              
              <h4 className="font-medium mt-2">3. User Management</h4>
              <p>You can manage users within your teams:</p>
              <ul className="list-disc pl-6">
                <li>Access the "User Management" section</li>
                <li>Assign roles to team members</li>
                <li>Manage team member access and permissions</li>
              </ul>
              
              <h4 className="font-medium mt-2">4. Reporting and Analytics</h4>
              <p>Use the "Reports" section to gain insights into bug trends and team performance:</p>
              <ul className="list-disc pl-6">
                <li>View bug resolution rates</li>
                <li>Track team performance metrics</li>
                <li>Analyze bug distribution by severity, priority, and assignee</li>
              </ul>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="admin" className="space-y-6 mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Administrator Documentation</CardTitle>
              <CardDescription>
                Guidelines for administrators using NexusBug
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <h3 className="text-lg font-medium">Administrator Permissions</h3>
              <p>Administrators have full access to all system features, including:</p>
              <ul className="list-disc pl-6 space-y-1">
                <li>Complete user management (create, edit, delete users)</li>
                <li>Role assignment for all users</li>
                <li>System-wide configuration and settings</li>
                <li>All bug management operations</li>
                <li>Team creation and management</li>
                <li>Access to all reports and analytics</li>
              </ul>
              
              <h3 className="text-lg font-medium mt-4">Administrator Workflow</h3>
              
              <h4 className="font-medium mt-2">1. User Management</h4>
              <p>To manage users in the system:</p>
              <ul className="list-disc pl-6">
                <li>Navigate to the "User Management" section</li>
                <li>Create new users or edit existing ones</li>
                <li>Assign or change user roles (Developer, QA, Lead, Admin)</li>
                <li>Deactivate or reactivate user accounts as needed</li>
              </ul>
              
              <h4 className="font-medium mt-2">2. Team Configuration</h4>
              <p>For team management:</p>
              <ul className="list-disc pl-6">
                <li>Access the "Teams" section</li>
                <li>Create and configure teams based on project requirements</li>
                <li>Assign team leads and members</li>
                <li>Manage team permissions and access</li>
              </ul>
              
              <h4 className="font-medium mt-2">3. System Settings</h4>
              <p>To configure system-wide settings:</p>
              <ul className="list-disc pl-6">
                <li>Navigate to "Settings" in the sidebar</li>
                <li>Configure notification preferences</li>
                <li>Customize bug tracking workflows</li>
                <li>Manage integration with other systems</li>
              </ul>
              
              <h4 className="font-medium mt-2">4. Advanced Reporting</h4>
              <p>Administrators have access to comprehensive reporting tools:</p>
              <ul className="list-disc pl-6">
                <li>Generate custom reports based on various parameters</li>
                <li>Track system-wide metrics and KPIs</li>
                <li>Export data for external analysis</li>
              </ul>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Documentation;
