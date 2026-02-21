import { useEffect, useState, useCallback, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { BrainLogo } from "@/components/BrainLogo";
import { CyberCard, CyberCardContent } from "@/components/ui/cyber-card";
import { Loader2 } from "lucide-react";
import { useGameSession } from "@/hooks/useGameSession";
import { supabase } from "@/integrations/supabase/client";
import { WaitingPlayersList } from "@/components/game/WaitingPlayersList";
import { AnimatedAvatar } from "@/components/game/AvatarSelector";

const GameWaiting = () => {
  const [dots, setDots] = useState("");
  const navigate = useNavigate();
  const { sessionData, isLoading, updateSessionState, checkSession } = useGameSession();
  const hasNavigatedRef = useRef(false);
  const sessionIdRef = useRef<string | null>(null);

  // Keep sessionId ref in sync
  useEffect(() => {
    if (sessionData?.sessionId) {
      sessionIdRef.current = sessionData.sessionId;
    }
  }, [sessionData?.sessionId]);

  // Dots animation
  useEffect(() => {
    const interval = setInterval(() => {
      setDots((prev) => (prev.length >= 3 ? "" : prev + "."));
    }, 500);
    return () => clearInterval(interval);
  }, []);

  // Check session on mount
  useEffect(() => {
    if (!sessionData && !isLoading) {
      checkSession();
    }
  }, [sessionData, isLoading, checkSession]);

  // Redirect if no session
  useEffect(() => {
    if (!isLoading && !sessionData) {
      navigate('/play');
    }
  }, [isLoading, sessionData, navigate]);

  // Navigate based on status - single source of truth
  const navigateToStatus = useCallback((status: string) => {
    if (hasNavigatedRef.current) return;
    if (status === 'playing') {
      hasNavigatedRef.current = true;
      navigate('/game/playing');
    } else if (status === 'finished') {
      hasNavigatedRef.current = true;
      navigate('/game/results');
    }
  }, [navigate]);

  // Check if already playing/finished on mount
  useEffect(() => {
    if (sessionData?.status && sessionData.status !== 'waiting') {
      navigateToStatus(sessionData.status);
    }
  }, [sessionData?.status, navigateToStatus]);

  // Realtime subscription + aggressive polling
  useEffect(() => {
    if (!sessionData?.sessionId) return;
    
    const sid = sessionData.sessionId;

    // Direct DB check function - doesn't rely on stale state
    const checkGameStatus = async () => {
      try {
        const { data: gameSession } = await supabase
          .from('game_sessions')
          .select('status, current_question_index, question_started_at')
          .eq('id', sid)
          .single();
        
        if (gameSession && gameSession.status !== 'waiting') {
          updateSessionState(
            gameSession.status,
            gameSession.current_question_index,
            gameSession.question_started_at
          );
          navigateToStatus(gameSession.status);
        }
      } catch (err) {
        console.error('Poll error:', err);
      }
    };

    // Realtime subscription
    const channel = supabase
      .channel(`waiting-${sid}-${Date.now()}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'game_sessions',
          filter: `id=eq.${sid}`
        },
        (payload) => {
          const newData = payload.new as {
            status: string;
            current_question_index: number;
            question_started_at: string | null;
          };
          
          updateSessionState(
            newData.status,
            newData.current_question_index,
            newData.question_started_at
          );
          navigateToStatus(newData.status);
        }
      )
      .subscribe((status) => {
        console.log('Waiting subscription:', status);
        // On subscribe, immediately check current state
        if (status === 'SUBSCRIBED') {
          checkGameStatus();
        }
      });

    // Aggressive polling every 2s as backup
    const pollInterval = setInterval(checkGameStatus, 2000);

    return () => {
      supabase.removeChannel(channel);
      clearInterval(pollInterval);
    };
  }, [sessionData?.sessionId, updateSessionState, navigateToStatus]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background cyber-grid flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background cyber-grid flex flex-col">
      {/* Animated background */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-1/3 left-1/4 w-64 h-64 bg-primary/5 rounded-full blur-3xl animate-float" />
        <div className="absolute bottom-1/3 right-1/4 w-96 h-96 bg-accent/5 rounded-full blur-3xl animate-float" style={{ animationDelay: "-3s" }} />
      </div>

      {/* Header */}
      <header className="relative z-10 border-b-2 border-border bg-background/80 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-4 flex items-center justify-center">
          <Link to="/" className="flex items-center gap-3">
            <BrainLogo size="sm" />
            <span className="font-display text-xl font-bold text-primary text-glow-primary">
              CYBERBRAIN
            </span>
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 flex-1 flex items-center justify-center p-4">
        <CyberCard glow="primary" className="w-full max-w-lg text-center">
          <CyberCardContent className="py-12">
            <div className="flex justify-center mb-6">
              <div className="relative">
                <BrainLogo size="lg" animated />
                <Loader2 className="absolute -bottom-2 -right-2 w-8 h-8 text-accent animate-spin" />
              </div>
            </div>

            <h1 className="font-display text-2xl font-bold uppercase mb-4 text-foreground">
              Kutilmoqda{dots}
            </h1>

            <p className="text-muted-foreground font-mono mb-8">
              O'qituvchi o'yinni boshlaguncha kuting
            </p>

            {/* Your Info */}
            <div className="bg-muted p-4 border-2 border-border mb-4">
              <div className="flex items-center justify-center gap-4">
                <AnimatedAvatar avatarId={sessionData?.avatar || 'avatar-1'} size="lg" />
                <div className="text-left">
                  <p className="font-display text-lg text-accent">
                    {sessionData?.nickname || 'Loading...'}
                  </p>
                  <p className="font-mono text-sm text-muted-foreground">
                    PIN: <span className="text-primary">{sessionData?.pin || '------'}</span>
                  </p>
                </div>
              </div>
            </div>

            {/* Other Players */}
            {sessionData?.sessionId && (
              <WaitingPlayersList 
                sessionId={sessionData.sessionId} 
                currentParticipantId={sessionData.participantId}
              />
            )}

            <p className="mt-8 text-xs text-muted-foreground font-mono">
              Sahifani yopmang. O'yin boshlanganda avtomatik o'tasiz.
            </p>
          </CyberCardContent>
        </CyberCard>
      </main>
    </div>
  );
};

export default GameWaiting;
