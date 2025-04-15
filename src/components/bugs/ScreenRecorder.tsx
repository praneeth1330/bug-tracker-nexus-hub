
import { useState } from 'react';
import { Video, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';

interface ScreenRecorderProps {
  onRecordingComplete: (blob: Blob, file: File) => void;
}

const ScreenRecorder = ({ onRecordingComplete }: ScreenRecorderProps) => {
  const [isRecording, setIsRecording] = useState(false);
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null);
  const [recordedChunks, setRecordedChunks] = useState<BlobPart[]>([]);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const { toast } = useToast();

  const startScreenRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ 
        video: { 
          // Fix the cursor type issue
          cursor: "always" as unknown as boolean
        },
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
        const url = URL.createObjectURL(blob);
        setPreviewUrl(url);
        setIsRecording(false);
        
        // Create file from blob
        const file = new File([blob], `screen-recording-${Date.now()}.webm`, { type: 'video/webm' });
        
        // Pass recording to parent
        onRecordingComplete(blob, file);
        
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

  return (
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
            disabled={isRecording || !!previewUrl}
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
      
      {previewUrl && (
        <div className="mt-4">
          <p className="text-sm font-medium">Screen Recording:</p>
          <div className="mt-2">
            <video 
              controls 
              src={previewUrl} 
              className="w-full max-h-64 rounded"
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default ScreenRecorder;
