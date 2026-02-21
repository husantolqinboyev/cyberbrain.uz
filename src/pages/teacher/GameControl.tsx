import { useEffect, useState, useCallback, useRef } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { BrainLogo } from "@/components/BrainLogo";
import { CyberButton } from "@/components/ui/cyber-button";
import { CyberCard, CyberCardHeader, CyberCardTitle, CyberCardContent } from "@/components/ui/cyber-card";
import { Play, SkipForward, Clock, StopCircle, Loader2, Trophy, Timer, Pause, Plus, PlayCircle, QrCode } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { LiveLeaderboard } from "@/components/teacher/LiveLeaderboard";
import { useGameSounds } from "@/hooks/useGameSounds";
import { GameQRCode } from "@/components/game/GameQRCode";
import { QRCodeFullscreen } from "@/components/game/QRCodeFullscreen";

interface Participant {
  id: string;
  nickname: string;
  total_score: number;
}

interface Question {
  id: string;
  question_text: string;
  options: string[];
  time_seconds: number;
  max_points: number;
  order_index: number;
  image_url?: string | null;
}

interface GameSession {
  id: string;
  pin_code: string;
  status: string;
  current_question_index: number;
  question_started_at: string | null;
  block_id: string;
}

const GameControl = () => {
  const [searchParams] = useSearchParams();
  const sessionId = searchParams.get("session");
  const navigate = useNavigate();
  const { toast } = useToast();
  
  const [session, setSession] = useState<GameSession | null>(null);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [timeLeft, setTimeLeft] = useState<number>(0);
  const [autoAdvance, setAutoAdvance] = useState(true);
  const [isPaused, setIsPaused] = useState(false);
  const [pausedTimeRemaining, setPausedTimeRemaining] = useState<number>(0);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const { playGameStart, playNextQuestion } = useGameSounds();

  // Fetch game session and related data
  useEffect(() => {
    if (!sessionId) {
      navigate("/teacher/dashboard");
      return;
    }

    const fetchData = async () => {
      // Get session
      const { data: sessionData, error: sessionError } = await supabase
        .from('game_sessions')
        .select('*')
        .eq('id', sessionId)
        .single();

      if (sessionError || !sessionData) {
        toast({ title: "Xato", description: "O'yin sessiyasi topilmadi", variant: "destructive" });
        navigate("/teacher/dashboard");
        return;
      }

      setSession(sessionData);

      // Get participants
      const { data: participantsData } = await supabase
        .from('participants')
        .select('id, nickname, total_score')
        .eq('session_id', sessionId)
        .order('total_score', { ascending: false });

      setParticipants(participantsData || []);

      // Get questions if block exists
      if (sessionData.block_id) {
        const { data: questionsData } = await supabase
          .from('questions')
          .select('id, question_text, options, time_seconds, max_points, order_index, image_url')
          .eq('block_id', sessionData.block_id)
          .order('order_index');

        if (questionsData) {
          setQuestions(questionsData.map(q => ({
            ...q,
            options: Array.isArray(q.options) ? q.options as string[] : [],
            image_url: q.image_url
          })));
        }
      }

      setIsLoading(false);
    };

    fetchData();

    // Subscribe to participants changes
    const participantsChannel = supabase
      .channel(`participants-${sessionId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'participants',
          filter: `session_id=eq.${sessionId}`
        },
        async () => {
          const { data } = await supabase
            .from('participants')
            .select('id, nickname, total_score')
            .eq('session_id', sessionId)
            .order('total_score', { ascending: false });
          setParticipants(data || []);
        }
      )
      .subscribe();

    // Subscribe to session changes
    const sessionChannel = supabase
      .channel(`session-control-${sessionId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'game_sessions',
          filter: `id=eq.${sessionId}`
        },
        (payload) => {
          setSession(payload.new as GameSession);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(participantsChannel);
      supabase.removeChannel(sessionChannel);
    };
  }, [sessionId, navigate, toast]);

  // Calculate time left based on question_started_at or paused state
  const calculateTimeLeft = useCallback(() => {
    if (isPaused) return pausedTimeRemaining;
    if (!session?.question_started_at || session.status !== 'playing') return 0;
    const currentQuestion = questions[session.current_question_index];
    if (!currentQuestion) return 0;
    
    const startTime = new Date(session.question_started_at).getTime();
    const elapsed = Math.floor((Date.now() - startTime) / 1000);
    return Math.max(0, currentQuestion.time_seconds - elapsed);
  }, [session?.question_started_at, session?.status, session?.current_question_index, questions, isPaused, pausedTimeRemaining]);

  // Timer effect - countdown and auto-advance
  useEffect(() => {
    if (session?.status !== 'playing' || isPaused) {
      setTimeLeft(isPaused ? pausedTimeRemaining : 0);
      return;
    }

    // Initial calculation
    setTimeLeft(calculateTimeLeft());

    // Update every second
    timerRef.current = setInterval(() => {
      const remaining = calculateTimeLeft();
      setTimeLeft(remaining);

      // Auto-advance when time runs out
      if (remaining === 0 && autoAdvance && !isPaused) {
        // Clear interval to prevent multiple calls
        if (timerRef.current) {
          clearInterval(timerRef.current);
          timerRef.current = null;
        }
        // Small delay to show 0 before advancing
        setTimeout(() => {
          nextQuestion();
        }, 1500);
      }
    }, 1000);

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [session?.status, session?.current_question_index, session?.question_started_at, calculateTimeLeft, autoAdvance, isPaused, pausedTimeRemaining]);

  // Pause/Resume timer
  const togglePause = useCallback(async () => {
    if (!session || session.status !== 'playing') return;
    
    if (!isPaused) {
      // Pause: save current time
      setPausedTimeRemaining(timeLeft);
      setIsPaused(true);
      toast({ title: "Timer to'xtatildi", description: `${timeLeft} soniya qoldi` });
    } else {
      // Resume: update question_started_at to reflect new start time
      const currentQuestion = questions[session.current_question_index];
      if (!currentQuestion) return;
      
      const newStartTime = new Date(Date.now() - (currentQuestion.time_seconds - pausedTimeRemaining) * 1000).toISOString();
      
      await supabase
        .from('game_sessions')
        .update({ question_started_at: newStartTime })
        .eq('id', session.id);
      
      setIsPaused(false);
      toast({ title: "Timer davom ettirildi" });
    }
  }, [isPaused, session, timeLeft, questions, pausedTimeRemaining, toast]);

  // Extend time by 10 seconds
  const extendTime = useCallback(async () => {
    if (!session || session.status !== 'playing') return;
    
    const currentQuestion = questions[session.current_question_index];
    if (!currentQuestion) return;
    
    if (isPaused) {
      // If paused, just add to paused time
      setPausedTimeRemaining(prev => prev + 10);
      toast({ title: "+10 soniya", description: "Vaqt uzaytirildi" });
    } else {
      // Update question_started_at to reflect extended time
      const currentRemaining = timeLeft;
      const newRemaining = currentRemaining + 10;
      const newStartTime = new Date(Date.now() - (currentQuestion.time_seconds - newRemaining) * 1000).toISOString();
      
      await supabase
        .from('game_sessions')
        .update({ question_started_at: newStartTime })
        .eq('id', session.id);
      
      toast({ title: "+10 soniya", description: "Vaqt uzaytirildi" });
    }
  }, [session, questions, isPaused, timeLeft, toast]);

  const startGame = async () => {
    if (!session || questions.length === 0) {
      toast({ title: "Xato", description: "Savollar topilmadi", variant: "destructive" });
      return;
    }

    const { error } = await supabase
      .from('game_sessions')
      .update({
        status: 'playing',
        started_at: new Date().toISOString(),
        current_question_index: 0,
        question_started_at: new Date().toISOString()
      })
      .eq('id', session.id);

    if (error) {
      toast({ title: "Xato", description: "O'yinni boshlashda xatolik", variant: "destructive" });
      return;
    }

    setIsPaused(false);
    setPausedTimeRemaining(0);
    playGameStart();
    toast({ title: "Muvaffaqiyat", description: "O'yin boshlandi!" });
  };

  const nextQuestion = useCallback(async () => {
    if (!session) return;

    const nextIndex = session.current_question_index + 1;
    
    if (nextIndex >= questions.length) {
      // End game
      await endGame();
      return;
    }

    // Reset pause state
    setIsPaused(false);
    setPausedTimeRemaining(0);

    const { error } = await supabase
      .from('game_sessions')
      .update({
        current_question_index: nextIndex,
        question_started_at: new Date().toISOString()
      })
      .eq('id', session.id);

    if (error) {
      toast({ title: "Xato", description: "Keyingi savolga o'tishda xatolik", variant: "destructive" });
    } else {
      playNextQuestion();
    }
  }, [session, questions.length, toast, playNextQuestion]);

  const endGame = async () => {
    if (!session) return;

    // Clear timer
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    const { error } = await supabase
      .from('game_sessions')
      .update({
        status: 'finished',
        ended_at: new Date().toISOString()
      })
      .eq('id', session.id);

    if (error) {
      toast({ title: "Xato", description: "O'yinni tugatishda xatolik", variant: "destructive" });
      return;
    }

    toast({ title: "O'yin tugadi", description: "Natijalarni ko'ring" });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background cyber-grid flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
      </div>
    );
  }

  const currentQuestion = questions[session?.current_question_index || 0];

  return (
    <div className="min-h-screen bg-background cyber-grid">
      {/* Animated background */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-20 right-20 w-64 h-64 bg-secondary/5 rounded-full blur-3xl animate-float" />
        <div className="absolute bottom-20 left-20 w-96 h-96 bg-primary/5 rounded-full blur-3xl animate-float" style={{ animationDelay: "-3s" }} />
      </div>

      {/* Header */}
      <header className="relative z-10 border-b-2 border-border bg-background/80 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3">
            <BrainLogo size="sm" />
            <span className="font-display text-xl font-bold text-primary text-glow-primary">
              CYBERBRAIN
            </span>
          </Link>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <span className="text-muted-foreground font-mono text-sm">PIN: </span>
              <span className="font-mono text-xl text-primary tracking-wider">
                {session?.pin_code}
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 container mx-auto px-4 py-8">
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Control Panel */}
          <div className="lg:col-span-2 space-y-6">
            {/* Status Card */}
            <CyberCard glow={session?.status === 'playing' ? 'accent' : 'primary'}>
              <CyberCardHeader>
                <CyberCardTitle className="flex items-center gap-2">
                  <Clock className="w-5 h-5" />
                  O'yin Holati
                </CyberCardTitle>
              </CyberCardHeader>
              <CyberCardContent>
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <p className="text-muted-foreground font-mono text-sm mb-1">Status</p>
                    <p className="font-display text-xl uppercase">
                      {session?.status === 'waiting' && <span className="text-secondary">Kutilmoqda</span>}
                      {session?.status === 'playing' && <span className="text-accent">O'ynalmoqda</span>}
                      {session?.status === 'finished' && <span className="text-primary">Tugadi</span>}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-muted-foreground font-mono text-sm mb-1">Savol</p>
                    <p className="font-display text-xl text-primary">
                      {(session?.current_question_index || 0) + 1} / {questions.length}
                    </p>
                  </div>
                </div>

                {/* Timer Display */}
                {session?.status === 'playing' && currentQuestion && (
                  <div className="mb-6">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <Timer className={`w-5 h-5 ${isPaused ? 'text-secondary' : timeLeft <= 5 ? 'text-destructive animate-pulse' : 'text-accent'}`} />
                        <span className="font-mono text-sm text-muted-foreground">
                          {isPaused ? "Timer to'xtatilgan" : 'Qolgan vaqt'}
                        </span>
                      </div>
                      <button
                        onClick={() => setAutoAdvance(!autoAdvance)}
                        className={`flex items-center gap-1 px-2 py-1 text-xs font-mono border rounded transition-colors ${
                          autoAdvance 
                            ? 'border-accent text-accent bg-accent/10' 
                            : 'border-muted-foreground text-muted-foreground'
                        }`}
                      >
                        {autoAdvance ? <Timer className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
                        {autoAdvance ? 'Avtomatik' : "Qo'lda"}
                      </button>
                    </div>
                    <div className="relative h-8 bg-muted border-2 border-border overflow-hidden">
                      <div 
                        className={`absolute inset-y-0 left-0 transition-all duration-1000 ${
                          isPaused ? 'bg-secondary' : timeLeft <= 5 ? 'bg-destructive' : timeLeft <= 10 ? 'bg-secondary' : 'bg-accent'
                        }`}
                        style={{ width: `${(timeLeft / currentQuestion.time_seconds) * 100}%` }}
                      />
                      <div className="absolute inset-0 flex items-center justify-center">
                        <span className={`font-display text-xl font-bold ${
                          timeLeft <= 5 ? 'text-destructive-foreground' : 'text-foreground'
                        }`}>
                          {timeLeft}s {isPaused && '⏸'}
                        </span>
                      </div>
                    </div>
                    
                    {/* Timer Controls */}
                    <div className="flex items-center gap-2 mt-3">
                      <button
                        onClick={togglePause}
                        className={`flex items-center gap-1 px-3 py-2 text-sm font-mono border-2 rounded transition-all hover:scale-105 ${
                          isPaused 
                            ? 'border-accent text-accent bg-accent/10 hover:bg-accent/20' 
                            : 'border-secondary text-secondary bg-secondary/10 hover:bg-secondary/20'
                        }`}
                      >
                        {isPaused ? <PlayCircle className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                        {isPaused ? "Davom ettirish" : "To'xtatish"}
                      </button>
                      <button
                        onClick={extendTime}
                        className="flex items-center gap-1 px-3 py-2 text-sm font-mono border-2 border-accent text-accent bg-accent/10 rounded transition-all hover:bg-accent/20 hover:scale-105"
                      >
                        <Plus className="w-4 h-4" />
                        +10s
                      </button>
                    </div>
                    
                    {timeLeft === 0 && autoAdvance && !isPaused && (
                      <p className="text-center text-sm text-accent font-mono mt-2 animate-pulse">
                        Keyingi savolga o'tilmoqda...
                      </p>
                    )}
                  </div>
                )}

                {/* Current Question Display */}
                {session?.status === 'playing' && currentQuestion && (
                  <div className="bg-muted p-4 border-2 border-border mb-6">
                    <p className="text-muted-foreground font-mono text-xs mb-2">
                      Hozirgi savol:
                    </p>
                    {currentQuestion.image_url && (
                      <img 
                        src={currentQuestion.image_url} 
                        alt="Savol rasmi" 
                        className="w-full h-32 object-contain mb-3 border border-border"
                      />
                    )}
                    <p className="font-display text-lg text-foreground">
                      {currentQuestion.question_text}
                    </p>
                    <div className="flex items-center gap-4 mt-3 text-sm text-muted-foreground font-mono">
                      <span><Clock className="w-4 h-4 inline mr-1" />{currentQuestion.time_seconds}s</span>
                      <span><Trophy className="w-4 h-4 inline mr-1" />{currentQuestion.max_points} ball</span>
                    </div>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex flex-wrap gap-4">
                  {session?.status === 'waiting' && (
                    <CyberButton onClick={startGame} disabled={participants.length === 0 || questions.length === 0}>
                      <Play className="w-5 h-5" />
                      O'yinni Boshlash
                    </CyberButton>
                  )}
                  
                  {session?.status === 'playing' && (
                    <>
                      <CyberButton onClick={nextQuestion} variant="secondary">
                        <SkipForward className="w-5 h-5" />
                        {(session.current_question_index + 1) >= questions.length ? "Tugatish" : "Keyingi Savol"}
                      </CyberButton>
                      <CyberButton onClick={endGame} variant="destructive">
                        <StopCircle className="w-5 h-5" />
                        O'yinni To'xtatish
                      </CyberButton>
                    </>
                  )}

                  {session?.status === 'finished' && (
                    <div className="flex gap-4">
                      <Link to={`/teacher/results?session=${sessionId}`}>
                        <CyberButton variant="accent">
                          <Trophy className="w-5 h-5" />
                          Natijalarni Ko'rish
                        </CyberButton>
                      </Link>
                      <Link to="/teacher/dashboard">
                        <CyberButton variant="outline">
                          Boshqaruv Paneliga Qaytish
                        </CyberButton>
                      </Link>
                    </div>
                  )}
                </div>
              </CyberCardContent>
            </CyberCard>

            {/* Questions List */}
            <CyberCard>
              <CyberCardHeader>
                <CyberCardTitle>Savollar Ro'yxati</CyberCardTitle>
              </CyberCardHeader>
              <CyberCardContent>
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {questions.map((q, index) => (
                    <div 
                      key={q.id} 
                      className={`p-3 border-2 ${
                        index === session?.current_question_index 
                          ? 'border-accent bg-accent/10' 
                          : index < (session?.current_question_index || 0)
                          ? 'border-muted bg-muted/50 opacity-50'
                          : 'border-border'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-sm text-muted-foreground w-6">
                          {index + 1}.
                        </span>
                        <span className="font-mono text-sm flex-1 truncate">
                          {q.question_text}
                        </span>
                        <span className="font-mono text-xs text-muted-foreground">
                          {q.time_seconds}s
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </CyberCardContent>
            </CyberCard>
          </div>

          {/* Sidebar - QR Code and Leaderboard */}
          <div className="space-y-6">
            {/* QR Code for joining - show when waiting */}
            {session?.status === 'waiting' && session?.pin_code && (
              <div>
                <h3 className="font-display text-lg mb-3 flex items-center gap-2">
                  <QrCode className="w-5 h-5 text-secondary" />
                  Qo'shilish
                </h3>
                <GameQRCode pinCode={session.pin_code} size={160} />
                <div className="mt-3 flex justify-center">
                  <QRCodeFullscreen pinCode={session.pin_code} />
                </div>
                <div className="mt-4 text-center">
                  <p className="text-muted-foreground font-mono text-sm mb-2">yoki PIN kiriting:</p>
                  <div className="bg-muted border-2 border-primary p-4 rounded">
                    <span className="font-display text-3xl text-primary tracking-[0.3em]">
                      {session.pin_code}
                    </span>
                  </div>
                </div>
              </div>
            )}
            
            {/* Live Leaderboard */}
            {sessionId && <LiveLeaderboard sessionId={sessionId} />}
          </div>
        </div>
      </main>
    </div>
  );
};

export default GameControl;
