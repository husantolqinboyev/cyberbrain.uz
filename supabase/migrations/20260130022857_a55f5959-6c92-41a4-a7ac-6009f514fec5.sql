-- First update existing 'active' rows to 'waiting' so we can change the constraint
UPDATE public.game_sessions SET status = 'waiting' WHERE status = 'active';

-- Drop the old constraint
ALTER TABLE public.game_sessions DROP CONSTRAINT IF EXISTS game_sessions_status_check;

-- Add updated constraint with 'playing' instead of 'active'
ALTER TABLE public.game_sessions ADD CONSTRAINT game_sessions_status_check 
CHECK (status = ANY (ARRAY['waiting'::text, 'playing'::text, 'finished'::text]));