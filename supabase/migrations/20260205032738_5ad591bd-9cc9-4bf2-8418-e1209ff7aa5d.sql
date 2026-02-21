-- Update join_game_session function to include avatar
CREATE OR REPLACE FUNCTION public.join_game_session(p_pin_code text, p_nickname text, p_avatar text DEFAULT NULL)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_session_id uuid;
  v_participant_id uuid;
BEGIN
  -- Find active waiting session with this PIN
  SELECT id INTO v_session_id
  FROM game_sessions
  WHERE pin_code = p_pin_code
    AND status = 'waiting';
  
  IF v_session_id IS NULL THEN
    RAISE EXCEPTION 'Session not found or not accepting players';
  END IF;
  
  -- Check if nickname already taken in this session
  IF EXISTS (
    SELECT 1 FROM participants 
    WHERE session_id = v_session_id AND nickname = p_nickname
  ) THEN
    RAISE EXCEPTION 'Nickname already taken in this session';
  END IF;
  
  -- Create participant with avatar
  INSERT INTO participants (session_id, nickname, avatar)
  VALUES (v_session_id, p_nickname, p_avatar)
  RETURNING id INTO v_participant_id;
  
  RETURN v_participant_id;
END;
$function$;