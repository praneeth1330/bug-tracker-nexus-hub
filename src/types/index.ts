
export type UserRole = 'admin' | 'lead' | 'qa' | 'developer';

export type BugPriority = 'low' | 'medium' | 'high' | 'critical';

export type BugStatus = 'open' | 'in-progress' | 'in-review' | 'resolved' | 'closed' | 'reopened';

export interface User {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  role: UserRole;
}

export interface Team {
  id: string;
  name: string;
  description?: string;
  members: User[];
}

export interface Project {
  id: string;
  name: string;
  description?: string;
  teams: Team[];
}

export interface BugComment {
  id: string;
  bugId: string;
  userId: string;
  user: User;
  content: string;
  attachments?: Attachment[];
  createdAt: string;
}

export interface Attachment {
  id: string;
  url: string;
  name: string;
  type: string;
  size: number;
}

export interface Bug {
  id: string;
  title: string;
  description: string;
  status: BugStatus;
  priority: BugPriority;
  projectId: string;
  project: Project;
  moduleId?: string;
  module?: string;
  environment?: string;
  stepsToReproduce?: string;
  expectedResult?: string;
  actualResult?: string;
  attachments?: Attachment[];
  reporterId: string;
  reporter: User;
  assigneeId?: string;
  assignee?: User;
  teamId?: string;
  team?: Team;
  comments?: BugComment[];
  createdAt: string;
  updatedAt: string;
}

// Mock user for development
export const currentUser: User = {
  id: '1',
  name: 'John Doe',
  email: 'john.doe@example.com',
  avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=John',
  role: 'developer'
};

// Mock data for development
export const mockBugs: Bug[] = [
  {
    id: 'BUG-001',
    title: 'Login button not working on Firefox',
    description: 'When clicking the login button on Firefox, nothing happens.',
    status: 'open',
    priority: 'high',
    projectId: '1',
    project: { id: '1', name: 'Web App', description: 'Main web application', teams: [] },
    environment: 'Production',
    stepsToReproduce: '1. Go to login page\n2. Fill in credentials\n3. Click login button',
    expectedResult: 'User should be logged in and redirected to dashboard',
    actualResult: 'Nothing happens, no errors in console',
    reporterId: '2',
    reporter: { id: '2', name: 'Alice Smith', email: 'alice@example.com', role: 'qa' },
    createdAt: '2023-05-10T10:30:00Z',
    updatedAt: '2023-05-10T10:30:00Z'
  },
  {
    id: 'BUG-002',
    title: 'Dashboard charts not loading data',
    description: 'Dashboard analytics charts show loading spinner indefinitely',
    status: 'in-progress',
    priority: 'medium',
    projectId: '1',
    project: { id: '1', name: 'Web App', description: 'Main web application', teams: [] },
    environment: 'Staging',
    reporterId: '2',
    reporter: { id: '2', name: 'Alice Smith', email: 'alice@example.com', role: 'qa' },
    assigneeId: '1',
    assignee: { id: '1', name: 'John Doe', email: 'john.doe@example.com', role: 'developer' },
    createdAt: '2023-05-12T14:20:00Z',
    updatedAt: '2023-05-13T09:15:00Z'
  },
  {
    id: 'BUG-003',
    title: 'API returns 500 error when submitting form with special characters',
    description: 'When the comment form includes special characters like & or <, the API returns a 500 error',
    status: 'resolved',
    priority: 'critical',
    projectId: '2',
    project: { id: '2', name: 'API Service', description: 'Backend API service', teams: [] },
    environment: 'Development',
    reporterId: '3',
    reporter: { id: '3', name: 'Bob Johnson', email: 'bob@example.com', role: 'developer' },
    assigneeId: '4',
    assignee: { id: '4', name: 'Emma Wilson', email: 'emma@example.com', role: 'developer' },
    createdAt: '2023-05-14T11:45:00Z',
    updatedAt: '2023-05-15T16:30:00Z'
  },
  {
    id: 'BUG-004',
    title: 'Mobile menu not closing on item selection',
    description: 'On mobile devices, the hamburger menu stays open after selecting a menu item',
    status: 'open',
    priority: 'low',
    projectId: '1',
    project: { id: '1', name: 'Web App', description: 'Main web application', teams: [] },
    environment: 'Production',
    reporterId: '5',
    reporter: { id: '5', name: 'David Brown', email: 'david@example.com', role: 'qa' },
    createdAt: '2023-05-16T09:10:00Z',
    updatedAt: '2023-05-16T09:10:00Z'
  },
  {
    id: 'BUG-005',
    title: 'PDF export missing table headers',
    description: 'When exporting report as PDF, the table headers are missing',
    status: 'in-review',
    priority: 'medium',
    projectId: '3',
    project: { id: '3', name: 'Reporting Tool', description: 'Analytics and reporting module', teams: [] },
    environment: 'Staging',
    reporterId: '2',
    reporter: { id: '2', name: 'Alice Smith', email: 'alice@example.com', role: 'qa' },
    assigneeId: '1',
    assignee: { id: '1', name: 'John Doe', email: 'john.doe@example.com', role: 'developer' },
    createdAt: '2023-05-18T13:25:00Z',
    updatedAt: '2023-05-19T10:45:00Z'
  }
];
