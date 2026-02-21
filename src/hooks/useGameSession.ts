import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';

const SESSION_STORAGE_KEY = 'cyberbrain_game_session';

interface GameSessionData {
  participantId: string;
  sessionId: string;
  nickname: string;
  pin: string;
  avatar: string | null;
  status: string;
  currentQuestionIndex: number;
  questionStartedAt: string | null;
  totalScore: number;
}

// Helper to save session to sessionStorage (per-tab, so multiple players on same browser work)
const saveSessionToStorage = (data: GameSessionData | null) => {
  if (data) {
    sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(data));
  } else {
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
  }
};

// Helper to load session from sessionStorage
const loadSessionFromStorage = (): GameSessionData | null => {
  try {
    const stored = sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (stored) {
      return JSON.parse(stored);
    }
  } catch {
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
  }
  return null;
};

export const useGameSession = () => {
  const [sessionData, setSessionData] = useState<GameSessionData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Check for existing session on mount
  const checkSession = useCallback(async () => {
    setIsLoading(true);
    
    // First try sessionStorage (faster, works on refresh within same tab)
    const storedSession = loadSessionFromStorage();
    
    try {
      // Always verify with backend, sending participantId from storage
      const response = await supabase.functions.invoke('game-session', {
        body: { action: 'get-session', participantId: storedSession?.participantId || null }
      });

      if (response.error || !response.data?.success) {
        // Backend session not found, try to restore from localStorage
        if (storedSession) {
          // Verify participant still exists in database
          const { data: participant, error: pError } = await supabase
            .from('participants')
            .select('id, nickname, session_id, total_score')
            .eq('id', storedSession.participantId)
            .single();

          if (!pError && participant) {
            // Get current game session state
            const { data: gameSession } = await supabase
              .from('game_sessions')
              .select('id, status, current_question_index, question_started_at, pin_code')
              .eq('id', participant.session_id)
              .single();

            if (gameSession) {
              // If game is finished, don't restore - clear session
              if (gameSession.status === 'finished') {
                setSessionData(null);
                saveSessionToStorage(null);
                setIsLoading(false);
                return;
              }

              const restoredData: GameSessionData = {
                participantId: participant.id,
                sessionId: gameSession.id,
                nickname: participant.nickname,
                pin: gameSession.pin_code,
                avatar: storedSession.avatar || null,
                status: gameSession.status,
                currentQuestionIndex: gameSession.current_question_index,
                questionStartedAt: gameSession.question_started_at,
                totalScore: participant.total_score
              };
              setSessionData(restoredData);
              saveSessionToStorage(restoredData);
              setIsLoading(false);
              return;
            }
          }
        }
        
        console.log('No active session');
        setSessionData(null);
        saveSessionToStorage(null);
      } else if (response.data?.success) {
        const newData: GameSessionData = {
          participantId: response.data.participant.id,
          sessionId: response.data.gameSession.id,
          nickname: response.data.participant.nickname,
          pin: response.data.pin,
          avatar: response.data.participant.avatar || null,
          status: response.data.gameSession.status,
          currentQuestionIndex: response.data.gameSession.current_question_index,
          questionStartedAt: response.data.gameSession.question_started_at,
          totalScore: response.data.participant.total_score
        };
        setSessionData(newData);
        saveSessionToStorage(newData);
      }
    } catch (err) {
      console.error('Error checking session:', err);
      // On network error, use stored session if available
      if (storedSession) {
        setSessionData(storedSession);
      } else {
        setSessionData(null);
        saveSessionToStorage(null);
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    checkSession();
  }, [checkSession]);

  // Join a game session
  const joinSession = async (pin: string, nickname: string, avatar?: string) => {
    setError(null);
    try {
      const response = await supabase.functions.invoke('game-session', {
        body: { action: 'join', pin, nickname, avatar: avatar || null }
      });

      if (response.error || response.data?.error) {
        const errorMessage = response.data?.error || response.error?.message || 'Failed to join session';
        setError(errorMessage);
        return { success: false, error: errorMessage };
      }

      const newData: GameSessionData = {
        participantId: response.data.participantId,
        sessionId: response.data.sessionId,
        nickname,
        pin,
        avatar: response.data.avatar || null,
        status: response.data.status,
        currentQuestionIndex: 0,
        questionStartedAt: null,
        totalScore: 0
      };
      
      setSessionData(newData);
      saveSessionToStorage(newData);

      return { success: true, participantId: response.data.participantId };
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to join session';
      setError(errorMessage);
      return { success: false, error: errorMessage };
    }
  };

  // Submit an answer
  const submitAnswer = async (questionId: string, selectedOption: number, responseTimeMs: number) => {
    if (!sessionData) {
      return { success: false, error: 'No active session' };
    }

    try {
      const response = await supabase.functions.invoke('game-session', {
        body: { 
          action: 'submit-answer',
          participantId: sessionData.participantId,
          questionId,
          selectedOption,
          responseTimeMs
        }
      });

      if (response.error || response.data?.error) {
        return { success: false, error: response.data?.error || 'Failed to submit answer' };
      }

      // Update local score
      if (response.data?.pointsEarned) {
        setSessionData(prev => prev ? {
          ...prev,
          totalScore: prev.totalScore + response.data.pointsEarned
        } : null);
      }

      return { 
        success: true, 
        isCorrect: response.data.isCorrect,
        pointsEarned: response.data.pointsEarned
      };
    } catch (err) {
      return { success: false, error: 'Failed to submit answer' };
    }
  };

  // Leave the session
  const leaveSession = async () => {
    try {
      await supabase.functions.invoke('game-session', {
        body: { action: 'leave' }
      });
      setSessionData(null);
      saveSessionToStorage(null);
    } catch (err) {
      console.error('Error leaving session:', err);
    }
  };

  // Update session data from realtime
  const updateSessionState = (status: string, currentQuestionIndex: number, questionStartedAt: string | null) => {
    setSessionData(prev => {
      if (!prev) return null;
      const updated = {
        ...prev,
        status,
        currentQuestionIndex,
        questionStartedAt
      };
      saveSessionToStorage(updated);
      return updated;
    });
  };

  return {
    sessionData,
    isLoading,
    error,
    joinSession,
    submitAnswer,
    leaveSession,
    updateSessionState,
    checkSession
  };
};