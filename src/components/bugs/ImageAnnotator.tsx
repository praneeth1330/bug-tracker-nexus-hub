
import { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Pencil, ArrowRight, X, Check } from 'lucide-react';

interface ImageAnnotatorProps {
  imageUrl: string;
  onSave: (annotatedImageUrl: string) => void;
  onCancel: () => void;
}

const ImageAnnotator = ({ imageUrl, onSave, onCancel }: ImageAnnotatorProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [ctx, setCtx] = useState<CanvasRenderingContext2D | null>(null);
  const [lastX, setLastX] = useState(0);
  const [lastY, setLastY] = useState(0);
  const [drawColor, setDrawColor] = useState('#FF0000'); // Red
  
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const context = canvas.getContext('2d');
    if (!context) return;
    
    setCtx(context);
    
    const img = new Image();
    img.src = imageUrl;
    img.onload = () => {
      canvas.width = img.width;
      canvas.height = img.height;
      context.drawImage(img, 0, 0);
      context.lineJoin = 'round';
      context.lineCap = 'round';
      context.lineWidth = 5;
    };
  }, [imageUrl]);
  
  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas || !ctx) return;
    
    setIsDrawing(true);
    
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    setLastX(x);
    setLastY(y);
    
    // Draw a starting dot
    ctx.beginPath();
    ctx.fillStyle = drawColor;
    ctx.arc(x, y, 2, 0, Math.PI * 2);
    ctx.fill();
  };
  
  const draw = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing || !ctx) return;
    
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    ctx.beginPath();
    ctx.strokeStyle = drawColor;
    ctx.moveTo(lastX, lastY);
    ctx.lineTo(x, y);
    ctx.stroke();
    
    setLastX(x);
    setLastY(y);
  };
  
  const stopDrawing = () => {
    setIsDrawing(false);
  };
  
  const handleSaveImage = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const annotatedImageUrl = canvas.toDataURL('image/png');
    onSave(annotatedImageUrl);
  };
  
  const drawArrow = (e: React.MouseEvent) => {
    const canvas = canvasRef.current;
    if (!canvas || !ctx) return;
    
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    // Draw the arrow line
    ctx.beginPath();
    ctx.strokeStyle = drawColor;
    ctx.moveTo(lastX, lastY);
    ctx.lineTo(x, y);
    ctx.stroke();
    
    // Calculate angle of the arrow
    const angle = Math.atan2(y - lastY, x - lastX);
    
    // Draw the arrow head
    ctx.beginPath();
    ctx.fillStyle = drawColor;
    ctx.moveTo(x, y);
    ctx.lineTo(
      x - 15 * Math.cos(angle - Math.PI / 6),
      y - 15 * Math.sin(angle - Math.PI / 6)
    );
    ctx.lineTo(
      x - 15 * Math.cos(angle + Math.PI / 6),
      y - 15 * Math.sin(angle + Math.PI / 6)
    );
    ctx.closePath();
    ctx.fill();
    
    setIsDrawing(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-lg shadow-lg max-w-4xl w-full p-4">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold">Annotate Image</h3>
          <Button variant="ghost" size="icon" onClick={onCancel}>
            <X className="h-4 w-4" />
          </Button>
        </div>
        
        <div className="flex gap-4 mb-4">
          <Button
            variant={drawColor === '#FF0000' ? 'default' : 'outline'}
            onClick={() => setDrawColor('#FF0000')}
            className="w-8 h-8 p-0"
            style={{ backgroundColor: drawColor === '#FF0000' ? '#FF0000' : undefined }}
          />
          <Button
            variant={drawColor === '#00FF00' ? 'default' : 'outline'}
            onClick={() => setDrawColor('#00FF00')}
            className="w-8 h-8 p-0"
            style={{ backgroundColor: drawColor === '#00FF00' ? '#00FF00' : undefined }}
          />
          <Button
            variant={drawColor === '#0000FF' ? 'default' : 'outline'}
            onClick={() => setDrawColor('#0000FF')}
            className="w-8 h-8 p-0"
            style={{ backgroundColor: drawColor === '#0000FF' ? '#0000FF' : undefined }}
          />
          <Button
            variant={drawColor === '#FFFF00' ? 'default' : 'outline'}
            onClick={() => setDrawColor('#FFFF00')}
            className="w-8 h-8 p-0"
            style={{ backgroundColor: drawColor === '#FFFF00' ? '#FFFF00' : undefined }}
          />
          
          <div className="border-l mx-2"></div>
          <Button variant="outline" onClick={(e) => {
            setIsDrawing(true);
            setLastX((e.target as HTMLButtonElement).getBoundingClientRect().left);
            setLastY((e.target as HTMLButtonElement).getBoundingClientRect().top);
          }}>
            <Pencil className="h-4 w-4 mr-2" />
            Draw
          </Button>
          
          <Button variant="outline" onClick={(e) => {
            setIsDrawing(true);
            setLastX((e.target as HTMLButtonElement).getBoundingClientRect().left);
            setLastY((e.target as HTMLButtonElement).getBoundingClientRect().top);
          }}>
            <ArrowRight className="h-4 w-4 mr-2" />
            Arrow
          </Button>
        </div>
        
        <div className="overflow-auto max-h-[60vh] border rounded">
          <canvas
            ref={canvasRef}
            onMouseDown={startDrawing}
            onMouseMove={draw}
            onMouseUp={stopDrawing}
            onMouseOut={stopDrawing}
            className="max-w-full"
            style={{ cursor: 'crosshair' }}
          />
        </div>
        
        <div className="flex justify-end gap-2 mt-4">
          <Button variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button onClick={handleSaveImage}>
            <Check className="h-4 w-4 mr-2" />
            Save
          </Button>
        </div>
      </div>
    </div>
  );
};

export default ImageAnnotator;
