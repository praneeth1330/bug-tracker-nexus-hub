
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useUser } from '@/hooks/use-user';
import { CheckCircle2, XCircle } from 'lucide-react';

const Documentation = () => {
  const { profile } = useUser();
  const role = profile?.role || 'developer';

  const PermissionItem = ({ allowed, label }: { allowed: boolean, label: string }) => (
    <div className="flex items-center gap-2 py-1">
      {allowed ? (
        <CheckCircle2 className="h-5 w-5 text-green-500" />
      ) : (
        <XCircle className="h-5 w-5 text-red-500" />
      )}
      <span>{label}</span>
    </div>
  );

  return (
    <div className="container mx-auto">
      <Card className="mb-8">
        <CardHeader>
          <CardTitle className="text-2xl">NexusBug Documentation</CardTitle>
          <CardDescription>
            Learn how to use our bug tracking system and understand the different user roles
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">
            Welcome to NexusBug, a comprehensive bug tracking system designed to streamline your
            development workflow. This documentation will help you understand how to use the system
            based on your role and permissions.
          </p>
        </CardContent>
      </Card>

      <Tabs defaultValue="features">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="features">Features</TabsTrigger>
          <TabsTrigger value="roles">User Roles</TabsTrigger>
          <TabsTrigger value="workflows">Workflows</TabsTrigger>
          <TabsTrigger value="tour">App Tour</TabsTrigger>
        </TabsList>
        
        <TabsContent value="features" className="space-y-6 mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Core Features</CardTitle>
              <CardDescription>
                Key functionality available in NexusBug
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h3 className="text-lg font-semibold">Bug Tracking</h3>
                <p className="text-muted-foreground">
                  Create, view, assign and manage bugs throughout their lifecycle. Each bug includes
                  detailed information like description, steps to reproduce, expected vs actual results,
                  priority, status, and assignee.
                </p>
              </div>
              
              <Separator />
              
              <div>
                <h3 className="text-lg font-semibold">Team Management</h3>
                <p className="text-muted-foreground">
                  Create and manage development teams. Assign team members to specific projects and bugs.
                  Team leads can oversee their team's progress and workload.
                </p>
              </div>
              
              <Separator />
              
              <div>
                <h3 className="text-lg font-semibold">Reporting</h3>
                <p className="text-muted-foreground">
                  Generate reports on bug resolution times, bug distribution by priority, status, assignees,
                  and more. Get insights into your team's performance and identify areas for improvement.
                </p>
              </div>
              
              <Separator />
              
              <div>
                <h3 className="text-lg font-semibold">User Management</h3>
                <p className="text-muted-foreground">
                  Administrators and team leads can manage user accounts, assign roles, and control access
                  permissions within the system.
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="roles" className="space-y-6 mt-6">
          <Card>
            <CardHeader>
              <CardTitle>User Roles and Permissions</CardTitle>
              <CardDescription>
                Understanding the different roles in NexusBug
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold mb-2">Developer</h3>
                <p className="text-muted-foreground mb-2">
                  Developers focus on fixing bugs assigned to them. They have limited permissions to ensure
                  they concentrate on development tasks.
                </p>
                <div className="bg-muted p-3 rounded-md">
                  <h4 className="font-medium mb-1">Permissions:</h4>
                  <PermissionItem allowed={true} label="View bugs" />
                  <PermissionItem allowed={true} label="Update bug status to 'in progress', 'review'" />
                  <PermissionItem allowed={false} label="Close or reopen bugs" />
                  <PermissionItem allowed={true} label="Assign bugs to themselves only" />
                  <PermissionItem allowed={true} label="Comment on bugs" />
                  <PermissionItem allowed={true} label="View teams" />
                  <PermissionItem allowed={false} label="Manage users" />
                </div>
              </div>
              
              <Separator />
              
              <div>
                <h3 className="text-lg font-semibold mb-2">QA</h3>
                <p className="text-muted-foreground mb-2">
                  QA team members are responsible for testing and verifying bug fixes. They have permissions
                  to report and close bugs after verification.
                </p>
                <div className="bg-muted p-3 rounded-md">
                  <h4 className="font-medium mb-1">Permissions:</h4>
                  <PermissionItem allowed={true} label="Create new bug reports" />
                  <PermissionItem allowed={true} label="View all bugs" />
                  <PermissionItem allowed={true} label="Close bugs after verification" />
                  <PermissionItem allowed={false} label="Reopen closed bugs" />
                  <PermissionItem allowed={true} label="Assign bugs to developers" />
                  <PermissionItem allowed={true} label="Comment on bugs" />
                  <PermissionItem allowed={true} label="View teams" />
                  <PermissionItem allowed={false} label="Manage users" />
                </div>
              </div>
              
              <Separator />
              
              <div>
                <h3 className="text-lg font-semibold mb-2">Lead</h3>
                <p className="text-muted-foreground mb-2">
                  Team leads oversee their development teams and have broader permissions to manage
                  bugs and team members.
                </p>
                <div className="bg-muted p-3 rounded-md">
                  <h4 className="font-medium mb-1">Permissions:</h4>
                  <PermissionItem allowed={true} label="Create, edit, and delete bug reports" />
                  <PermissionItem allowed={true} label="Change bug status (including close and reopen)" />
                  <PermissionItem allowed={true} label="Assign bugs to any team member" />
                  <PermissionItem allowed={true} label="Manage team members" />
                  <PermissionItem allowed={true} label="Create and edit teams" />
                  <PermissionItem allowed={true} label="Access reports and analytics" />
                  <PermissionItem allowed={true} label="Manage user roles" />
                </div>
              </div>
              
              <Separator />
              
              <div>
                <h3 className="text-lg font-semibold mb-2">Admin</h3>
                <p className="text-muted-foreground mb-2">
                  Administrators have full access to all features and can manage system-wide settings.
                </p>
                <div className="bg-muted p-3 rounded-md">
                  <h4 className="font-medium mb-1">Permissions:</h4>
                  <PermissionItem allowed={true} label="Full access to all features" />
                  <PermissionItem allowed={true} label="Manage all bugs and projects" />
                  <PermissionItem allowed={true} label="Create, edit, and delete teams" />
                  <PermissionItem allowed={true} label="Assign and change user roles" />
                  <PermissionItem allowed={true} label="Configure system settings" />
                  <PermissionItem allowed={true} label="Access all reports and analytics" />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="workflows" className="space-y-6 mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Common Workflows</CardTitle>
              <CardDescription>
                Step-by-step guides for common tasks in NexusBug
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold mb-2">Bug Lifecycle</h3>
                <ol className="list-decimal list-inside space-y-2 text-muted-foreground ml-4">
                  <li><strong>Creation:</strong> QA or lead creates a new bug report with details</li>
                  <li><strong>Triage:</strong> Bug is prioritized and assigned to a developer</li>
                  <li><strong>In Progress:</strong> Developer works on fixing the bug</li>
                  <li><strong>Review:</strong> Code is submitted for review</li>
                  <li><strong>Testing:</strong> QA verifies the fix</li>
                  <li><strong>Closed:</strong> Bug is marked as resolved</li>
                  <li><strong>Reopened:</strong> If necessary, bugs can be reopened by leads or admins</li>
                </ol>
              </div>
              
              <Separator />
              
              <div>
                <h3 className="text-lg font-semibold mb-2">Reporting a New Bug (QA)</h3>
                <ol className="list-decimal list-inside space-y-2 text-muted-foreground ml-4">
                  <li>Navigate to "Report Bug" from the sidebar</li>
                  <li>Fill in all required fields (title, description, steps to reproduce)</li>
                  <li>Add screenshots or attachments if available</li>
                  <li>Set priority and environment details</li>
                  <li>Submit the bug report</li>
                </ol>
              </div>
              
              <Separator />
              
              <div>
                <h3 className="text-lg font-semibold mb-2">Working on a Bug (Developer)</h3>
                <ol className="list-decimal list-inside space-y-2 text-muted-foreground ml-4">
                  <li>View assigned bugs in "My Tasks" or "Bugs" section</li>
                  <li>Assign an unassigned bug to yourself if needed</li>
                  <li>Change status to "In Progress" when you start working</li>
                  <li>Add comments to document your progress or ask questions</li>
                  <li>Change status to "Review" when ready for testing</li>
                </ol>
              </div>
              
              <Separator />
              
              <div>
                <h3 className="text-lg font-semibold mb-2">Managing Teams (Lead/Admin)</h3>
                <ol className="list-decimal list-inside space-y-2 text-muted-foreground ml-4">
                  <li>Navigate to "Teams" from the sidebar</li>
                  <li>Create a new team and add a description</li>
                  <li>Add team members from the user list</li>
                  <li>Assign projects to the team</li>
                  <li>Monitor team progress through reports</li>
                </ol>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="tour" className="space-y-6 mt-6">
          <Card>
            <CardHeader>
              <CardTitle>App Tour</CardTitle>
              <CardDescription>
                Information about the interactive app tour
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h3 className="text-lg font-semibold">About the Tour</h3>
                <p className="text-muted-foreground">
                  NexusBug includes an interactive tour that guides new users through the main features
                  of the application. The tour is automatically shown during your first three logins
                  to help you get familiar with the system.
                </p>
              </div>
              
              <Separator />
              
              <div>
                <h3 className="text-lg font-semibold">Tour Features</h3>
                <ul className="list-disc list-inside space-y-2 text-muted-foreground ml-4">
                  <li>Role-specific guidance tailored to your permissions</li>
                  <li>Interactive navigation through different sections</li>
                  <li>Step-by-step introduction to key features</li>
                  <li>Option to skip or exit the tour at any time</li>
                </ul>
              </div>
              
              <Separator />
              
              <div>
                <h3 className="text-lg font-semibold">Accessing the Tour Later</h3>
                <p className="text-muted-foreground">
                  If you need to revisit the tour after your first three logins, you can contact your
                  administrator to reset your tour status. The tour is designed to be helpful without
                  being intrusive, showing only during your initial experience with NexusBug.
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {role === 'developer' && (
        <Card className="mt-8">
          <CardHeader>
            <CardTitle>Developer Quick Reference</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">
              As a developer, you can view bugs in the system, assign bugs to yourself, update bug 
              statuses to 'in progress' or 'review', and comment on bugs. You cannot close or reopen 
              bugs or assign bugs to other developers.
            </p>
          </CardContent>
        </Card>
      )}

      {role === 'qa' && (
        <Card className="mt-8">
          <CardHeader>
            <CardTitle>QA Quick Reference</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">
              As QA, you can create new bug reports, view all bugs in the system, close bugs after 
              verification, assign bugs to developers, and comment on bugs. You cannot reopen closed 
              bugs - this requires lead or admin permission.
            </p>
          </CardContent>
        </Card>
      )}

      {(role === 'lead' || role === 'admin') && (
        <Card className="mt-8">
          <CardHeader>
            <CardTitle>Management Quick Reference</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">
              As a {role}, you have full access to manage bugs, teams, and users. You can change any bug 
              status, assign bugs to any team member, and access all reports and settings. Use the User 
              Management section to adjust user roles and permissions.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default Documentation;
