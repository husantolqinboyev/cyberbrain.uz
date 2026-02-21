import { useState } from "react";
import { Loader2, ImageOff, ZoomIn } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogTrigger,
} from "@/components/ui/dialog";

interface QuestionImageProps {
  src: string;
  alt?: string;
  className?: string;
  allowZoom?: boolean;
}

export const QuestionImage = ({ src, alt = "Savol rasmi", className = "", allowZoom = true }: QuestionImageProps) => {
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  const handleLoad = () => {
    setIsLoading(false);
  };

  const handleError = () => {
    setIsLoading(false);
    setHasError(true);
  };

  if (hasError) {
    return (
      <div className={`flex items-center justify-center bg-muted/50 border-2 border-dashed border-border p-8 ${className}`}>
        <div className="text-center">
          <ImageOff className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
          <p className="text-sm text-muted-foreground font-mono">Rasm yuklanmadi</p>
        </div>
      </div>
    );
  }

  const imageContent = (
    <div className={`relative ${className}`}>
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-muted/50">
          <Loader2 className="w-6 h-6 text-primary animate-spin" />
        </div>
      )}
      <img
        src={src}
        alt={alt}
        onLoad={handleLoad}
        onError={handleError}
        className={`w-full h-auto object-contain max-h-64 ${isLoading ? 'opacity-0' : 'opacity-100'} transition-opacity`}
      />
      {allowZoom && !isLoading && (
        <div className="absolute bottom-2 right-2 bg-background/80 p-1 rounded opacity-70 hover:opacity-100 transition-opacity">
          <ZoomIn className="w-4 h-4 text-foreground" />
        </div>
      )}
    </div>
  );

  if (!allowZoom) return imageContent;

  return (
    <Dialog>
      <DialogTrigger asChild>
        <div className="cursor-pointer hover:opacity-90 transition-opacity">
          {imageContent}
        </div>
      </DialogTrigger>
      <DialogContent className="max-w-4xl p-2 bg-background/95 border-2 border-border">
        <img
          src={src}
          alt={alt}
          className="w-full h-auto max-h-[80vh] object-contain"
        />
      </DialogContent>
    </Dialog>
  );
};

export default QuestionImage;
