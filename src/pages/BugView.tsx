
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { ChevronLeft, MessageSquare, PaperclipIcon, Send } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { mockBugs } from '@/types';
import { cn } from '@/lib/utils';

const BugView = () => {
  const { bugId } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [bug, setBug] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [comment, setComment] = useState('');

  // Status colors
  const statusColors = {
    'open': 'bg-yellow-100 text-yellow-800 border-yellow-200',
    'in-progress': 'bg-blue-100 text-blue-800 border-blue-200',
    'resolved': 'bg-green-100 text-green-800 border-green-200',
    'closed': 'bg-gray-100 text-gray-800 border-gray-200',
  };

  // Priority colors
  const priorityColors = {
    'low': 'bg-green-100 text-green-800 border-green-200',
    'medium': 'bg-orange-100 text-orange-800 border-orange-200',
    'high': 'bg-red-100 text-red-800 border-red-200',
  };

  useEffect(() => {
    // Simulate loading data
    setLoading(true);
    
    setTimeout(() => {
      const foundBug = mockBugs.find((b) => b.id === bugId);
      
      if (foundBug) {
        setBug(foundBug);
      } else {
        toast({
          variant: "destructive",
          title: "Bug not found",
          description: "The bug you are looking for could not be found",
        });
        navigate('/bugs');
      }
      
      setLoading(false);
    }, 500);
  }, [bugId, navigate, toast]);

  const handleBack = () => {
    navigate('/bugs');
  };

  const handleSubmitComment = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!comment.trim()) return;
    
    toast({
      title: "Comment submitted",
      description: "Your comment has been submitted successfully",
    });
    
    setComment('');
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!bug) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Bug not found</CardTitle>
          <CardDescription>
            The bug you're looking for doesn't exist or has been removed
          </CardDescription>
        </CardHeader>
        <CardFooter>
          <Button variant="outline" onClick={handleBack}>
            <ChevronLeft className="mr-2 h-4 w-4" /> Back to Bugs
          </Button>
        </CardFooter>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Button variant="outline" size="sm" onClick={handleBack}>
          <ChevronLeft className="mr-1 h-4 w-4" /> Back
        </Button>
        <h2 className="text-2xl font-bold">{bug.id}: {bug.title}</h2>
      </div>
      
      <div className="flex flex-col lg:flex-row gap-6">
        <div className="flex-1 space-y-6">
          <Card>
            <CardHeader>
              <div className="flex justify-between">
                <div>
                  <CardTitle>Bug Details</CardTitle>
                  <CardDescription>
                    Reported on {new Date(bug.created_at).toLocaleDateString()}
                  </CardDescription>
                </div>
                <div className="flex gap-2">
                  <Badge variant="outline" className={cn(statusColors[bug.status as keyof typeof statusColors] || 'bg-gray-100')}>
                    {bug.status}
                  </Badge>
                  <Badge variant="outline" className={cn(priorityColors[bug.priority as keyof typeof priorityColors] || 'bg-gray-100')}>
                    {bug.priority} priority
                  </Badge>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <h3 className="font-medium mb-1">Description</h3>
                <p className="text-sm">{bug.description}</p>
              </div>
              
              <Tabs defaultValue="details">
                <TabsList>
                  <TabsTrigger value="details">Details</TabsTrigger>
                  <TabsTrigger value="steps">Steps to Reproduce</TabsTrigger>
                  <TabsTrigger value="attachments">Attachments</TabsTrigger>
                </TabsList>
                <TabsContent value="details" className="pt-4 space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <h4 className="text-sm font-medium">Environment</h4>
                      <p className="text-sm text-muted-foreground">{bug.environment || 'Not specified'}</p>
                    </div>
                    <div>
                      <h4 className="text-sm font-medium">Module</h4>
                      <p className="text-sm text-muted-foreground">{bug.module_id || 'Not specified'}</p>
                    </div>
                  </div>
                  
                  <div>
                    <h4 className="text-sm font-medium">Expected Result</h4>
                    <p className="text-sm text-muted-foreground">{bug.expected_result || 'Not specified'}</p>
                  </div>
                  
                  <div>
                    <h4 className="text-sm font-medium">Actual Result</h4>
                    <p className="text-sm text-muted-foreground">{bug.actual_result || 'Not specified'}</p>
                  </div>
                </TabsContent>
                <TabsContent value="steps" className="pt-4">
                  {bug.steps_to_reproduce ? (
                    <p className="text-sm">{bug.steps_to_reproduce}</p>
                  ) : (
                    <p className="text-sm text-muted-foreground">No steps to reproduce provided</p>
                  )}
                </TabsContent>
                <TabsContent value="attachments" className="pt-4">
                  <div className="text-center py-8 text-muted-foreground">
                    No attachments available
                  </div>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle>Comments</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="text-center py-8 text-muted-foreground">
                No comments yet
              </div>
              
              <Separator />
              
              <form onSubmit={handleSubmitComment} className="space-y-4">
                <Textarea 
                  placeholder="Add a comment..." 
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  className="min-h-24"
                />
                <div className="flex justify-between items-center">
                  <Button type="button" variant="ghost" size="sm">
                    <PaperclipIcon className="h-4 w-4 mr-1" /> Attach
                  </Button>
                  <Button type="submit" disabled={!comment.trim()}>
                    <MessageSquare className="h-4 w-4 mr-1" /> Comment
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
        
        <div className="w-full lg:w-80 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>People</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">Reporter</p>
                  <div className="flex items-center gap-2 mt-1">
                    <Avatar className="h-6 w-6">
                      <AvatarImage src="/placeholder.svg" alt="Reporter" />
                      <AvatarFallback>JD</AvatarFallback>
                    </Avatar>
                    <span className="text-sm">John Doe</span>
                  </div>
                </div>
              </div>
              
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">Assignee</p>
                  <div className="flex items-center gap-2 mt-1">
                    <Avatar className="h-6 w-6">
                      <AvatarImage src="/placeholder.svg" alt="Assignee" />
                      <AvatarFallback>JS</AvatarFallback>
                    </Avatar>
                    <span className="text-sm">Jane Smith</span>
                  </div>
                </div>
                <Button variant="outline" size="sm">Change</Button>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle>Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button className="w-full" variant="outline">
                Assign to me
              </Button>
              <Button className="w-full" variant="outline">
                Change Status
              </Button>
              <Button className="w-full" variant="outline">
                Update Priority
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default BugView;
