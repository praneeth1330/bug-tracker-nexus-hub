
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useToast } from "@/components/ui/use-toast";
import { Bug, Upload, Video, ArrowUp, X } from "lucide-react";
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
import { BugPriority } from "@/types";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { supabase } from "@/integrations/supabase/client";

const formSchema = z.object({
  title: z.string().min(5, {
    message: "Title must be at least 5 characters.",
  }),
  description: z.string().min(10, {
    message: "Description must be at least 10 characters.",
  }),
  priority: z.enum(["low", "medium", "high", "critical"] as const),
  projectId: z.string(),
  environment: z.string().optional(),
  stepsToReproduce: z.string().optional(),
  expectedResult: z.string().optional(),
  actualResult: z.string().optional(),
});

// Define project options
const projectOptions = [
  { id: "1", name: "Amorphic" },
  { id: "2", name: "IDP" },
  { id: "3", name: "BI" }
];

// Define environment options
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
  const [isRecording, setIsRecording] = useState(false);
  const [screenRecording, setScreenRecording] = useState<Blob | null>(null);
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null);
  const [recordedChunks, setRecordedChunks] = useState<BlobPart[]>([]);
  const [previewImages, setPreviewImages] = useState<{file: File, url: string}[]>([]);
  const [selectedImage, setSelectedImage] = useState<{file: File, url: string} | null>(null);
  const [annotatedImages, setAnnotatedImages] = useState<{file: File, annotatedUrl: string}[]>([]);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: "",
      description: "",
      priority: "medium",
      projectId: "",
      environment: "",
      stepsToReproduce: "",
      expectedResult: "",
      actualResult: "",
    },
  });

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    setIsSubmitting(true);
    
    try {
      console.log("Form values:", values);
      console.log("Attachments:", attachments);
      console.log("Screen recording:", screenRecording);
      console.log("Annotated images:", annotatedImages);
      
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        throw new Error("User not authenticated");
      }
      
      // First upload any attachments to storage
      const uploadedAttachments = [];
      
      // Upload regular attachments
      for (const file of attachments) {
        const { data, error } = await supabase.storage
          .from("bug_attachments")
          .upload(`${Date.now()}_${file.name}`, file);
        
        if (error) throw error;
        
        const { data: { publicUrl } } = supabase.storage
          .from("bug_attachments")
          .getPublicUrl(data.path);
        
        uploadedAttachments.push({
          name: file.name,
          url: publicUrl,
          type: file.type,
          size: file.size
        });
      }
      
      // Upload screen recording if exists
      if (screenRecording) {
        const filename = `screen_recording_${Date.now()}.webm`;
        const { data, error } = await supabase.storage
          .from("bug_attachments")
          .upload(filename, screenRecording);
        
        if (error) throw error;
        
        const { data: { publicUrl } } = supabase.storage
          .from("bug_attachments")
          .getPublicUrl(data.path);
        
        uploadedAttachments.push({
          name: 'Screen Recording',
          url: publicUrl,
          type: screenRecording.type,
          size: screenRecording.size
        });
      }
      
      // Upload annotated images if exists
      for (const item of annotatedImages) {
        const blob = await fetch(item.annotatedUrl).then(r => r.blob());
        const filename = `annotated_${Date.now()}_${item.file.name}`;
        
        const { data, error } = await supabase.storage
          .from("bug_attachments")
          .upload(filename, blob);
          
        if (error) throw error;
        
        const { data: { publicUrl } } = supabase.storage
          .from("bug_attachments")
          .getPublicUrl(data.path);
        
        uploadedAttachments.push({
          name: `Annotated: ${item.file.name}`,
          url: publicUrl,
          type: blob.type,
          size: blob.size
        });
      }
      
      // Then insert the bug report
      const { data, error } = await supabase
        .from("bugs")
        .insert({
          title: values.title,
          description: values.description,
          status: 'open',
          priority: values.priority,
          projectId: values.projectId,
          environment: values.environment,
          stepsToReproduce: values.stepsToReproduce,
          expectedResult: values.expectedResult,
          actualResult: values.actualResult,
          reporterId: user.id
        })
        .select();
      
      if (error) throw error;
      
      // Add attachments
      if (uploadedAttachments.length > 0 && data && data[0]) {
        const bugId = data[0].id;
        
        const attachmentRecords = uploadedAttachments.map(att => ({
          bug_id: bugId,
          name: att.name,
          url: att.url,
          type: att.type,
          size: att.size
        }));
        
        const { error: attachmentError } = await supabase
          .from("attachments")
          .insert(attachmentRecords);
          
        if (attachmentError) throw attachmentError;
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
        description: "Please try again later.",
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
      
      // Create preview URLs for image files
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
    
    // Also remove from preview images if it exists there
    setPreviewImages(prev => prev.filter(p => p.file !== removedFile));
    
    // If this was the selected image, clear selection
    if (selectedImage?.file === removedFile) {
      setSelectedImage(null);
    }
    
    // Remove from annotated images if it exists there
    setAnnotatedImages(prev => prev.filter(p => p.file !== removedFile));
  };
  
  const startScreenRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ 
        video: { cursor: "always" },
        audio: true 
      });
      
      const recorder = new MediaRecorder(stream);
      const chunks: BlobPart[] = [];
      
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunks.push(e.data);
          setRecordedChunks([...chunks]);
        }
      };
      
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'video/webm' });
        setScreenRecording(blob);
        setIsRecording(false);
        
        // Add to attachments
        const file = new File([blob], `screen-recording-${Date.now()}.webm`, { type: 'video/webm' });
        setAttachments(prev => [...prev, file]);
        
        // Stop all tracks
        stream.getTracks().forEach(track => track.stop());
      };
      
      recorder.start(1000);
      setMediaRecorder(recorder);
      setIsRecording(true);
      
      toast({
        title: "Screen recording started",
        description: "Recording your screen. Click Stop when done.",
      });
      
    } catch (error) {
      console.error("Error starting screen recording:", error);
      toast({
        title: "Screen recording failed",
        description: "Could not access your screen.",
        variant: "destructive",
      });
    }
  };
  
  const stopScreenRecording = () => {
    if (mediaRecorder) {
      mediaRecorder.stop();
      toast({
        title: "Screen recording stopped",
        description: "Your recording has been saved.",
      });
    }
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
                name="projectId"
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
            
            {/* Screen Recording Controls */}
            <div className="border rounded-md p-4 bg-muted/20">
              <Label htmlFor="screen-recording" className="font-medium mb-2 block">Screen Recording</Label>
              <p className="text-sm text-muted-foreground mb-4">
                Record your screen to demonstrate the bug. This will be attached to your bug report.
              </p>
              
              <div className="flex gap-2">
                {!isRecording ? (
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={startScreenRecording}
                    disabled={isRecording}
                  >
                    <Video className="h-4 w-4 mr-2" />
                    Start Screen Recording
                  </Button>
                ) : (
                  <Button 
                    type="button" 
                    variant="destructive" 
                    onClick={stopScreenRecording}
                  >
                    <X className="h-4 w-4 mr-2" />
                    Stop Recording
                  </Button>
                )}
              </div>
              
              {screenRecording && (
                <div className="mt-4">
                  <p className="text-sm font-medium">Screen Recording:</p>
                  <div className="mt-2">
                    <video 
                      controls 
                      src={URL.createObjectURL(screenRecording)} 
                      className="w-full max-h-64 rounded"
                    />
                  </div>
                </div>
              )}
            </div>
            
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
    </Card>
  );
};

export default BugReportForm;
