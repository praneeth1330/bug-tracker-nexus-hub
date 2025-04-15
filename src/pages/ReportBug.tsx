
import { BugReportForm } from "@/components/bugs/BugReportForm";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

const ReportBug = () => {
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const handleFormSubmit = () => {
    setIsSubmitting(false);
    navigate('/bugs');
  };
  
  const handleFormStart = () => {
    setIsSubmitting(true);
  };
  
  return (
    <div className="container mx-auto py-6 px-4">
      <div className="mb-6">
        <Button 
          variant="ghost" 
          onClick={() => navigate("/bugs")}
          className="flex items-center gap-2 mb-2"
          disabled={isSubmitting}
        >
          <ArrowLeft className="h-4 w-4" /> Back to bugs
        </Button>
        <h2 className="text-3xl font-bold">Report a Bug</h2>
        <p className="text-muted-foreground mt-1">
          Fill out the form below to report a new bug.
        </p>
      </div>
      
      <Card>
        <CardHeader>
          <CardTitle>New Bug Report</CardTitle>
        </CardHeader>
        <CardContent>
          <BugReportForm 
            onSubmit={handleFormSubmit} 
          />
        </CardContent>
      </Card>
    </div>
  );
};

export default ReportBug;
