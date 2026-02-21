// Image compression and validation utilities

const MAX_FILE_SIZE = 1 * 1024 * 1024; // 1MB max
const TARGET_MAX_DIMENSION = 800;
const COMPRESSION_QUALITY = 0.6;

export interface CompressedImage {
  file: File;
  preview: string;
  originalSize: number;
  compressedSize: number;
}

export const compressImage = async (file: File): Promise<CompressedImage> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let { width, height } = img;
        
        // Calculate new dimensions maintaining aspect ratio
        if (width > TARGET_MAX_DIMENSION || height > TARGET_MAX_DIMENSION) {
          if (width > height) {
            height = (height / width) * TARGET_MAX_DIMENSION;
            width = TARGET_MAX_DIMENSION;
          } else {
            width = (width / height) * TARGET_MAX_DIMENSION;
            height = TARGET_MAX_DIMENSION;
          }
        }
        
        canvas.width = width;
        canvas.height = height;
        
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Could not get canvas context'));
          return;
        }
        
        ctx.drawImage(img, 0, 0, width, height);
        
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new Error('Could not compress image'));
              return;
            }
            
            const compressedFile = new File([blob], file.name, {
              type: 'image/jpeg',
              lastModified: Date.now(),
            });
            
            resolve({
              file: compressedFile,
              preview: canvas.toDataURL('image/jpeg', COMPRESSION_QUALITY),
              originalSize: file.size,
              compressedSize: blob.size,
            });
          },
          'image/jpeg',
          COMPRESSION_QUALITY
        );
      };
      
      img.onerror = () => {
        reject(new Error('Could not load image'));
      };
    };
    
    reader.onerror = () => {
      reject(new Error('Could not read file'));
    };
  });
};

export const validateImage = (file: File): { valid: boolean; error?: string } => {
  const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
  
  if (!allowedTypes.includes(file.type)) {
    return { valid: false, error: 'Faqat JPEG, PNG, GIF, WEBP formatlar qo\'llab-quvvatlanadi' };
  }
  
  if (file.size > MAX_FILE_SIZE * 5) { // 5MB absolute max before compression
    return { valid: false, error: 'Fayl hajmi 5MB dan oshmasligi kerak' };
  }
  
  return { valid: true };
};

export const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};
