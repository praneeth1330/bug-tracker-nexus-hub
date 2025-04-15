
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import { Bug, Upload, Video, ArrowUp, X, Check } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { supabase } from "@/integrations/supabase/client";
import ImageAnnotator from "./ImageAnnotator";
import ScreenRecorder from "./ScreenRecorder";

const bugPriorityOptions = ["low", "medium", "high", "critical"] as const;

const formSchema = z.object({
  title: z.string().min(5, {
    message: "Title must be at least 5 characters.",
  }),
  description: z.string().min(10, {
    message: "Description must be at least 10 characters.",
  }),
  priority: z.enum(bugPriorityOptions),
  project_id: z.string(),
  environment: z.string().optional(),
  stepsToReproduce: z.string().optional(),
  expectedResult: z.string().optional(),
  actualResult: z.string().optional(),
});

const projectOptions = [
  { id: "00000000-0000-0000-0000-000000000001", name: "Amorphic" },
  { id: "00000000-0000-0000-0000-000000000002", name: "IDP" },
  { id: "00000000-0000-0000-0000-000000000003", name: "BI" }
];

const environmentOptions = [
  { id: "dev", name: "dev" },
  { id: "dev1", name: "dev1" },
  { id: "dev2", name: "dev2" },
  { id: "dev3", name: "dev3" },
  { id: "qa", name: "qa" },
];

const BugReportForm = () => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [attachments, setAttachments] = useState<File[]>([]);
  const [screenRecording, setScreenRecording] = useState<Blob | null>(null);
  const [previewImages, setPreviewImages] = useState<{file: File, url: string}[]>([]);
  const [selectedImage, setSelectedImage] = useState<{file: File, url: string} | null>(null);
  const [annotatedImages, setAnnotatedImages] = useState<{file: File, annotatedUrl: string}[]>([]);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: "",
      description: "",
      priority: "medium",
      project_id: projectOptions[0].id,
      environment: "",
      stepsToReproduce: "",
      expectedResult: "",
      actualResult: "",
    },
  });

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    setIsSubmitting(true);
    
    try {
      console.log("Starting bug submission process");
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        throw new Error("User not authenticated");
      }
      
      // Generate a UUID for the bug ID
      const bugId = crypto.randomUUID(); 
      console.log("Generated bug ID:", bugId);
      
      // Insert the bug
      const { error: bugError } = await supabase
        .from("bugs")
        .insert({
          id: bugId,
          title: values.title,
          description: values.description,
          status: 'open',
          priority: values.priority,
          project_id: values.project_id,
          environment: values.environment || null,
          steps_to_reproduce: values.stepsToReproduce || null,
          expected_result: values.expectedResult || null,
          actual_result: values.actualResult || null,
          reporter_id: user.id
        });
      
      if (bugError) {
        console.error("Error inserting bug:", bugError);
        throw bugError;
      }
      
      console.log("Bug inserted successfully with ID:", bugId);
      
      // Check if bucket exists and create it if it doesn't
      const { data: buckets } = await supabase.storage.listBuckets();
      const bucketExists = buckets?.some(bucket => bucket.name === 'bug_attachments');
      
      if (!bucketExists) {
        console.log("Bucket does not exist, creating it now");
        const { error: createBucketError } = await supabase.storage.createBucket('bug_attachments', {
          public: true
        });
        
        if (createBucketError) {
          console.error("Error creating bucket:", createBucketError);
          // Continue with bug creation even if bucket creation fails
          toast({
            title: "Warning",
            description: "Bug created but file upload failed: " + createBucketError.message,
            variant: "destructive",
          });
          navigate("/bugs");
          return;
        }
      }
      
      const uploadedAttachments = [];
      
      // Upload attachments if any
      if (attachments.length > 0 || screenRecording || annotatedImages.length > 0) {
        console.log("Uploading attachments");
        
        // Upload regular attachments
        for (const file of attachments) {
          try {
            console.log("Uploading file:", file.name);
            const filePath = `${bugId}/${Date.now()}_${file.name}`;
            
            const { data: uploadData, error: uploadError } = await supabase.storage
              .from("bug_attachments")
              .upload(filePath, file);
            
            if (uploadError) {
              console.error("Error uploading file:", uploadError);
              continue; // Skip this file but continue with others
            }
            
            const { data: publicUrlData } = supabase.storage
              .from("bug_attachments")
              .getPublicUrl(filePath);
            
            uploadedAttachments.push({
              name: file.name,
              url: publicUrlData.publicUrl,
              type: file.type,
              size: file.size,
              bug_id: bugId
            });
          } catch (err) {
            console.error("Error in file upload process:", err);
          }
        }
        
        // Upload screen recording if exists
        if (screenRecording) {
          try {
            const filename = `${bugId}/screen_recording_${Date.now()}.webm`;
            
            const { data: uploadData, error: uploadError } = await supabase.storage
              .from("bug_attachments")
              .upload(filename, screenRecording);
            
            if (!uploadError) {
              const { data: publicUrlData } = supabase.storage
                .from("bug_attachments")
                .getPublicUrl(filename);
              
              uploadedAttachments.push({
                name: 'Screen Recording',
                url: publicUrlData.publicUrl,
                type: screenRecording.type,
                size: screenRecording.size,
                bug_id: bugId
              });
            } else {
              console.error("Error uploading screen recording:", uploadError);
            }
          } catch (err) {
            console.error("Error in screen recording upload:", err);
          }
        }
        
        // Upload annotated images if any
        for (const item of annotatedImages) {
          try {
            const blob = await fetch(item.annotatedUrl).then(r => r.blob());
            const filename = `${bugId}/annotated_${Date.now()}_${item.file.name}`;
            
            const { data: uploadData, error: uploadError } = await supabase.storage
              .from("bug_attachments")
              .upload(filename, blob);
            
            if (!uploadError) {
              const { data: publicUrlData } = supabase.storage
                .from("bug_attachments")
                .getPublicUrl(filename);
              
              uploadedAttachments.push({
                name: `Annotated: ${item.file.name}`,
                url: publicUrlData.publicUrl,
                type: blob.type,
                size: blob.size,
                bug_id: bugId
              });
            } else {
              console.error("Error uploading annotated image:", uploadError);
            }
          } catch (err) {
            console.error("Error in annotated image upload:", err);
          }
        }
      }
      
      // Insert attachment records if any were uploaded
      if (uploadedAttachments.length > 0) {
        console.log("Saving attachment records:", uploadedAttachments.length);
        
        const { error: attachmentError } = await supabase
          .from("attachments")
          .insert(uploadedAttachments);
        
        if (attachmentError) {
          console.error("Error inserting attachments:", attachmentError);
          // Don't throw error here, just log it
        }
      }
      
      toast({
        title: "Bug reported successfully!",
        description: "Your bug report has been submitted.",
      });
      
      navigate("/bugs");
    } catch (error) {
      console.error("Error reporting bug:", error);
      toast({
        title: "Error reporting bug",
        description: error instanceof Error ? error.message : "Please try again later.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files);
      setAttachments(prev => [...prev, ...newFiles]);
      
      newFiles.forEach(file => {
        if (file.type.startsWith('image/')) {
          const url = URL.createObjectURL(file);
          setPreviewImages(prev => [...prev, {file, url}]);
        }
      });
    }
  };

  const removeAttachment = (index: number) => {
    const newAttachments = [...attachments];
    const removedFile = newAttachments.splice(index, 1)[0];
    setAttachments(newAttachments);
    
    setPreviewImages(prev => prev.filter(p => p.file !== removedFile));
    
    if (selectedImage?.file === removedFile) {
      setSelectedImage(null);
    }
    
    setAnnotatedImages(prev => prev.filter(p => p.file !== removedFile));
  };

  const selectImageForAnnotation = (image: {file: File, url: string}) => {
    setSelectedImage(image);
  };

  const saveAnnotatedImage = (annotatedDataUrl: string) => {
    if (selectedImage) {
      setAnnotatedImages(prev => [
        ...prev.filter(i => i.file !== selectedImage.file),
        { file: selectedImage.file, annotatedUrl: annotatedDataUrl }
      ]);
      setSelectedImage(null);
      
      toast({
        title: "Image annotated",
        description: "Your annotations have been saved.",
      });
    }
  };

  const handleRecordingComplete = (blob: Blob, file: File) => {
    setScreenRecording(blob);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Bug className="h-5 w-5" />
          Report Bug
        </CardTitle>
        <CardDescription>
          Fill out the form below to report a new bug. Provide as much detail as
          possible.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Title*</FormLabel>
                    <FormControl>
                      <Input placeholder="Brief description of the bug" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="priority"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Priority*</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select priority" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="low">Low</SelectItem>
                        <SelectItem value="medium">Medium</SelectItem>
                        <SelectItem value="high">High</SelectItem>
                        <SelectItem value="critical">Critical</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <FormField
                control={form.control}
                name="project_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Project*</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select project" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {projectOptions.map((project) => (
                          <SelectItem key={project.id} value={project.id}>
                            {project.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="environment"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Environment</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select environment" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {environmentOptions.map((env) => (
                          <SelectItem key={env.id} value={env.id}>
                            {env.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description*</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Detailed description of the bug"
                      className="min-h-20"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="stepsToReproduce"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Steps to Reproduce</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="1. Go to page X&#10;2. Click on Y&#10;3. Observe Z"
                      className="min-h-20"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    List the steps to reproduce the bug in a numbered list.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <FormField
                control={form.control}
                name="expectedResult"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Expected Result</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="What should happen"
                        className="min-h-20"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="actualResult"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Actual Result</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="What actually happened"
                        className="min-h-20"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            
            <ScreenRecorder 
              onRecordingComplete={handleRecordingComplete} 
            />
            
            <div>
              <Label htmlFor="attachments">Attachments</Label>
              <div className="mt-2 flex flex-col gap-2">
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => document.getElementById("file-upload")?.click()}
                  >
                    <Upload className="h-4 w-4 mr-2" />
                    Upload Files
                  </Button>
                  <Input
                    id="file-upload"
                    type="file"
                    multiple
                    className="hidden"
                    onChange={handleFileChange}
                  />
                  <span className="text-sm text-muted-foreground">
                    Upload screenshots, videos, or logs.
                  </span>
                </div>
                
                {previewImages.length > 0 && (
                  <div className="mt-4">
                    <p className="text-sm font-medium mb-2">Image Previews:</p>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {previewImages.map((preview, index) => (
                        <div key={index} className="relative border rounded overflow-hidden">
                          <img 
                            src={preview.url} 
                            alt={`Preview ${index}`}
                            className="w-full h-40 object-cover"
                          />
                          <div className="absolute inset-0 bg-black/0 hover:bg-black/10 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => selectImageForAnnotation(preview)}
                            >
                              Annotate
                            </Button>
                          </div>
                          {annotatedImages.some(img => img.file === preview.file) && (
                            <div className="absolute top-2 right-2 bg-green-500 text-white rounded-full p-1">
                              <ArrowUp className="h-3 w-3" />
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                
                {attachments.length > 0 && (
                  <div className="mt-2">
                    <p className="text-sm font-medium mb-1">Attached Files:</p>
                    <ul className="text-sm">
                      {attachments.map((file, index) => (
                        <li key={index} className="flex items-center gap-2 py-1">
                          <span className="flex-1 truncate">{file.name}</span>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => removeAttachment(index)}
                            className="h-6 w-6 p-0 text-muted-foreground hover:text-destructive"
                          >
                            ✕
                          </Button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
            
            <div className="flex justify-end gap-4">
              <Button type="button" variant="outline" onClick={() => navigate(-1)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Submitting..." : "Submit Bug Report"}
              </Button>
            </div>
          </form>
        </Form>
      </CardContent>
      
      {selectedImage && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <Card className="w-full max-w-4xl max-h-[90vh] overflow-auto">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Annotate Image</CardTitle>
              <Button variant="ghost" onClick={() => setSelectedImage(null)}>✕</Button>
            </CardHeader>
            <CardContent>
              <ImageAnnotator 
                imageUrl={selectedImage.url}
                onSave={saveAnnotatedImage}
                onCancel={() => setSelectedImage(null)}
              />
            </CardContent>
          </Card>
        </div>
      )}
    </Card>
  );
};

export default BugReportForm;
