import { useState, useRef } from "react";
import { Upload, X, Loader2, Image as ImageIcon, CheckCircle } from "lucide-react";
import { CyberButton } from "@/components/ui/cyber-button";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { compressImage, validateImage, formatFileSize } from "@/lib/imageUtils";

interface ImageUploadProps {
  value?: string | null;
  onChange: (url: string | null) => void;
  disabled?: boolean;
}

export const ImageUpload = ({ value, onChange, disabled }: ImageUploadProps) => {
  const [isUploading, setIsUploading] = useState(false);
  const [compressionInfo, setCompressionInfo] = useState<{ original: number; compressed: number } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file
    const validation = validateImage(file);
    if (!validation.valid) {
      toast({ title: "Xato", description: validation.error, variant: "destructive" });
      return;
    }

    setIsUploading(true);
    setCompressionInfo(null);

    try {
      // Compress image before upload
      const compressed = await compressImage(file);
      
      setCompressionInfo({
        original: compressed.originalSize,
        compressed: compressed.compressedSize
      });

      const fileName = `${crypto.randomUUID()}.jpg`;
      const filePath = `questions/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('question-images')
        .upload(filePath, compressed.file, {
          contentType: 'image/jpeg',
          cacheControl: '3600',
        });

      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage
        .from('question-images')
        .getPublicUrl(filePath);

      onChange(urlData.publicUrl);
      
      const savedPercent = Math.round((1 - compressed.compressedSize / compressed.originalSize) * 100);
      toast({ 
        title: "Muvaffaqiyat", 
        description: `Rasm yuklandi (${savedPercent}% optimizatsiya qilindi)` 
      });
    } catch (err) {
      console.error('Upload error:', err);
      toast({ title: "Xato", description: "Rasmni yuklashda xatolik", variant: "destructive" });
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleRemove = async () => {
    if (value) {
      // Extract file path from URL
      try {
        const url = new URL(value);
        const pathParts = url.pathname.split('/');
        const filePath = pathParts.slice(pathParts.indexOf('question-images') + 1).join('/');
        
        await supabase.storage.from('question-images').remove([filePath]);
      } catch (err) {
        console.error('Error removing file:', err);
      }
    }
    onChange(null);
    setCompressionInfo(null);
  };

  return (
    <div className="space-y-2">
      <label className="font-mono text-sm text-muted-foreground flex items-center gap-2">
        <ImageIcon className="w-4 h-4" />
        Savol rasmi (ixtiyoriy)
      </label>
      
      {value ? (
        <div className="relative border-2 border-border p-2 bg-muted/30">
          <img 
            src={value} 
            alt="Savol rasmi" 
            className="w-full h-32 object-contain"
          />
          {compressionInfo && (
            <div className="absolute bottom-2 left-2 bg-background/90 px-2 py-1 text-xs font-mono flex items-center gap-1">
              <CheckCircle className="w-3 h-3 text-accent" />
              {formatFileSize(compressionInfo.original)} → {formatFileSize(compressionInfo.compressed)}
            </div>
          )}
          <CyberButton
            type="button"
            variant="destructive"
            size="sm"
            className="absolute top-2 right-2"
            onClick={handleRemove}
            disabled={disabled}
          >
            <X className="w-4 h-4" />
          </CyberButton>
        </div>
      ) : (
        <div 
          className="border-2 border-dashed border-border p-6 text-center cursor-pointer hover:border-primary transition-colors"
          onClick={() => !disabled && !isUploading && fileInputRef.current?.click()}
        >
          {isUploading ? (
            <div className="flex flex-col items-center gap-2">
              <Loader2 className="w-8 h-8 text-primary animate-spin" />
              <span className="font-mono text-sm text-muted-foreground">Optimizatsiya qilinmoqda...</span>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <Upload className="w-8 h-8 text-muted-foreground" />
              <span className="font-mono text-sm text-muted-foreground">Rasm yuklash uchun bosing</span>
              <span className="font-mono text-xs text-muted-foreground/60">
                PNG, JPG, GIF, WEBP (avtomatik optimizatsiya)
              </span>
            </div>
          )}
        </div>
      )}
      
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/gif,image/webp"
        onChange={handleFileSelect}
        className="hidden"
        disabled={disabled || isUploading}
      />
    </div>
  );
};

export default ImageUpload;
