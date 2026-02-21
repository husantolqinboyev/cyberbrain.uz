-- Add avatar column to participants table
ALTER TABLE public.participants ADD COLUMN avatar TEXT DEFAULT NULL;

-- Create index for faster queries
CREATE INDEX idx_participants_session_avatar ON public.participants(session_id, avatar);