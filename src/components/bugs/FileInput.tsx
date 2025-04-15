
import React, { useRef, useState } from 'react';
import { Button } from "@/components/ui/button";
import { PaperClip, X } from "lucide-react";

interface FileInputProps {
  onChange: (files: FileList | null) => void;
}

export const FileInput = ({ onChange }: FileInputProps) => {
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      const fileArray = Array.from(files);
      setSelectedFiles([...selectedFiles, ...fileArray]);
      onChange(files);
    }
  };

  const removeFile = (index: number) => {
    const newFiles = [...selectedFiles];
    newFiles.splice(index, 1);
    setSelectedFiles(newFiles);
    
    // Create a new FileList-like object
    const dataTransfer = new DataTransfer();
    newFiles.forEach(file => dataTransfer.items.add(file));
    onChange(dataTransfer.files.length > 0 ? dataTransfer.files : null);
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center space-x-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => inputRef.current?.click()}
        >
          <PaperClip className="mr-2 h-4 w-4" />
          Attach Files
        </Button>
        <input
          type="file"
          ref={inputRef}
          onChange={handleFileChange}
          multiple
          className="hidden"
        />
      </div>
      
      {selectedFiles.length > 0 && (
        <div className="flex flex-wrap gap-2 mt-2">
          {selectedFiles.map((file, index) => (
            <div 
              key={index} 
              className="flex items-center gap-1 bg-muted px-2 py-1 rounded-md text-xs"
            >
              <span className="truncate max-w-[150px]">{file.name}</span>
              <button 
                type="button" 
                onClick={() => removeFile(index)} 
                className="text-muted-foreground hover:text-destructive"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
