-- Add image_url column to questions table for image-based questions
ALTER TABLE public.questions 
ADD COLUMN IF NOT EXISTS image_url TEXT;

-- Add theme column to quiz_blocks for animation theming
ALTER TABLE public.quiz_blocks 
ADD COLUMN IF NOT EXISTS theme TEXT DEFAULT 'cyber';

-- Create storage bucket for question images
INSERT INTO storage.buckets (id, name, public) 
VALUES ('question-images', 'question-images', true)
ON CONFLICT (id) DO NOTHING;

-- Storage policies for question images
CREATE POLICY "Question images are publicly accessible" 
ON storage.objects 
FOR SELECT 
USING (bucket_id = 'question-images');

CREATE POLICY "Authenticated users can upload question images" 
ON storage.objects 
FOR INSERT 
WITH CHECK (bucket_id = 'question-images' AND auth.role() = 'authenticated');

CREATE POLICY "Users can update their uploaded images" 
ON storage.objects 
FOR UPDATE 
USING (bucket_id = 'question-images' AND auth.role() = 'authenticated');

CREATE POLICY "Users can delete their uploaded images" 
ON storage.objects 
FOR DELETE 
USING (bucket_id = 'question-images' AND auth.role() = 'authenticated');