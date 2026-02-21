import { useEffect, useState, useCallback, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { BrainLogo } from "@/components/BrainLogo";
import { CyberButton } from "@/components/ui/cyber-button";
import { CyberCard, CyberCardContent } from "@/components/ui/cyber-card";
import { Clock, CheckCircle, XCircle, Loader2, Trophy } from "lucide-react";
import { useGameSession } from "@/hooks/useGameSession";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { GameAnimations, ConfettiEffect, TimerAnimation, FireworksEffect } from "@/components/game/GameAnimations";
import { QuestionImage } from "@/components/game/QuestionImage";
import { useGameSounds } from "@/hooks/useGameSounds";
import { AnimatedAvatar } from "@/components/game/AvatarSelector";

interface Question {
  id: string;
  question_text: string;
  options: string[];
  time_seconds: number;
  max_points: number;
  correct_option: number;
  image_url?: string | null;
}

const GamePlaying = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { sessionData, isLoading, submitAnswer, updateSessionState, checkSession } = useGameSession();
  const { playCorrect, playIncorrect, playTick, playTimeUp, resetWarning, initAudioContext } = useGameSounds();
  
  const [currentQuestion, setCurrentQuestion] = useState<Question | null>(null);
  const [timeLeft, setTimeLeft] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [answerResult, setAnswerResult] = useState<{ isCorrect: boolean; pointsEarned: number } | null>(null);
  const [hasAnswered, setHasAnswered] = useState(false);
  const [showResult, setShowResult] = useState(false);
  const [questionStartTime, setQuestionStartTime] = useState<number>(0);
  const [blockTitle, setBlockTitle] = useState<string>("");
  const [showConfetti, setShowConfetti] = useState(false);
  const [showFireworks, setShowFireworks] = useState(false);
  const lastTickRef = useRef<number>(0);
  const soundInitRef = useRef<boolean>(false);

  // Check session on mount
  useEffect(() => {
    if (!sessionData && !isLoading) {
      checkSession();
    }
  }, [sessionData, isLoading, checkSession]);

  // Redirect if no session or game ended
  useEffect(() => {
    if (!isLoading && !sessionData) {
      navigate('/play');
      return;
    }
    if (sessionData?.status === 'finished') {
      navigate('/game/results');
    }
    if (sessionData?.status === 'waiting') {
      navigate('/game/waiting');
    }
  }, [isLoading, sessionData?.status, navigate]);

  // Fetch current question based on session state
  const fetchCurrentQuestion = useCallback(async () => {
    if (!sessionData?.sessionId) return;

    // Get session to find block_id
    const { data: session } = await supabase
      .from('game_sessions')
      .select('block_id, current_question_index, question_started_at')
      .eq('id', sessionData.sessionId)
      .single();

    if (!session?.block_id) return;

    // Get block title for animations
    const { data: block } = await supabase
      .from('quiz_blocks')
      .select('title')
      .eq('id', session.block_id)
      .single();
    
    if (block) {
      setBlockTitle(block.title);
    }

    // Get current question
    const { data: questions } = await supabase
      .from('questions')
      .select('id, question_text, options, time_seconds, max_points, correct_option, image_url')
      .eq('block_id', session.block_id)
      .order('order_index')
      .range(session.current_question_index, session.current_question_index);

    if (questions && questions.length > 0) {
      const q = questions[0];
      setCurrentQuestion({
        ...q,
        options: Array.isArray(q.options) ? q.options as string[] : [],
        image_url: q.image_url
      });
      
      // Reset state for new question
      setSelectedOption(null);
      setAnswerResult(null);
      setHasAnswered(false);
      setShowResult(false);
      setShowConfetti(false);
      setShowFireworks(false);
      resetWarning();
      lastTickRef.current = 0;

      // Calculate remaining time based on question_started_at
      if (session.question_started_at) {
        const startTime = new Date(session.question_started_at).getTime();
        setQuestionStartTime(startTime);
        const elapsed = Math.floor((Date.now() - startTime) / 1000);
        const remaining = Math.max(0, q.time_seconds - elapsed);
        setTimeLeft(remaining);

        // Check if already answered this question
        const { data: existingAnswer } = await supabase
          .from('answers')
          .select('id, is_correct, points_earned')
          .eq('participant_id', sessionData.participantId)
          .eq('question_id', q.id)
          .single();

        if (existingAnswer) {
          setHasAnswered(true);
          setAnswerResult({
            isCorrect: existingAnswer.is_correct,
            pointsEarned: existingAnswer.points_earned
          });
        }
      }
    }
  }, [sessionData?.sessionId, sessionData?.participantId]);

  // Fetch question when session data changes
  useEffect(() => {
    if (sessionData?.status === 'playing') {
      fetchCurrentQuestion();
    }
  }, [sessionData?.status, sessionData?.currentQuestionIndex, fetchCurrentQuestion]);

  // Subscribe to game session changes with polling backup
  useEffect(() => {
    if (!sessionData?.sessionId) return;

    const channel = supabase
      .channel(`game-playing-${sessionData.sessionId}-${Date.now()}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'game_sessions',
          filter: `id=eq.${sessionData.sessionId}`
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

          // Handle status changes
          if (newData.status === 'finished') {
            navigate('/game/results');
          }
        }
      )
      .subscribe((status) => {
        console.log('Playing realtime subscription:', status);
      });

    // Polling backup every 2 seconds for status changes
    const pollInterval = setInterval(async () => {
      const { data: gameSession } = await supabase
        .from('game_sessions')
        .select('status, current_question_index, question_started_at')
        .eq('id', sessionData.sessionId)
        .single();
        
      if (gameSession) {
        // Handle status change
        if (gameSession.status === 'finished') {
          navigate('/game/results');
          return;
        }
        
        // Handle question change
        if (gameSession.current_question_index !== sessionData.currentQuestionIndex ||
            gameSession.status !== sessionData.status) {
          updateSessionState(
            gameSession.status,
            gameSession.current_question_index,
            gameSession.question_started_at
          );
        }
      }
    }, 2000);

    return () => {
      supabase.removeChannel(channel);
      clearInterval(pollInterval);
    };
  }, [sessionData?.sessionId, sessionData?.currentQuestionIndex, sessionData?.status, navigate, updateSessionState]);

  // Timer countdown - persists on refresh with sound effects
  useEffect(() => {
    if (timeLeft <= 0 || hasAnswered) return;

    const interval = setInterval(() => {
      // Recalculate based on server time to handle page refresh
      if (questionStartTime && currentQuestion) {
        const elapsed = Math.floor((Date.now() - questionStartTime) / 1000);
        const remaining = Math.max(0, currentQuestion.time_seconds - elapsed);
        setTimeLeft(remaining);
        
        // Play tick sound in last 5 seconds (only once per second)
        if (remaining <= 5 && remaining > 0 && remaining !== lastTickRef.current && soundInitRef.current) {
          lastTickRef.current = remaining;
          playTick();
        }
        
        // Play time's up sound
        if (remaining === 0 && soundInitRef.current) {
          playTimeUp();
          // Show result when time runs out
          setShowResult(true);
        }
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [timeLeft, hasAnswered, questionStartTime, currentQuestion, playTick, playTimeUp]);

  // Show confetti/fireworks when result is revealed
  useEffect(() => {
    if (showResult && answerResult) {
      if (answerResult.isCorrect) {
        setShowConfetti(true);
        if (answerResult.pointsEarned >= 800) {
          setShowFireworks(true);
        }
        toast({
          title: "To'g'ri!",
          description: `+${answerResult.pointsEarned} ball`,
        });
      } else {
        toast({
          title: "Noto'g'ri",
          description: "Keyingisida omad!",
          variant: "destructive"
        });
      }
    }
  }, [showResult, answerResult, toast]);

  const handleSelectOption = async (optionIndex: number) => {
    if (hasAnswered || !currentQuestion || timeLeft <= 0) return;
    
    // Initialize audio context on first interaction
    if (!soundInitRef.current) {
      initAudioContext();
      soundInitRef.current = true;
    }

    setSelectedOption(optionIndex);
    setHasAnswered(true);

    // Calculate response time
    const responseTimeMs = questionStartTime 
      ? Date.now() - questionStartTime 
      : currentQuestion.time_seconds * 1000;

    const result = await submitAnswer(currentQuestion.id, optionIndex, responseTimeMs);

    if (result.success) {
      setAnswerResult({
        isCorrect: result.isCorrect || false,
        pointsEarned: result.pointsEarned || 0
      });
      
      if (result.isCorrect) {
        playCorrect();
      } else {
        playIncorrect();
      }
    } else {
      toast({
        title: "Xato",
        description: result.error || "Javob yuborishda xatolik",
        variant: "destructive"
      });
      setHasAnswered(false);
      setSelectedOption(null);
    }
  };

  if (isLoading || !currentQuestion) {
    return (
      <div className="min-h-screen bg-background cyber-grid flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
      </div>
    );
  }

  const optionColors = ['default', 'secondary', 'accent', 'destructive'] as const;

  return (
    <div className="min-h-screen bg-background flex flex-col overflow-hidden">
      {/* Animated background based on topic */}
      <GameAnimations 
        theme={blockTitle} 
        isCorrect={answerResult?.isCorrect} 
        isActive={true} 
      />
      
      {/* Confetti for correct answers */}
      <ConfettiEffect isActive={showConfetti} />
      
      {/* Fireworks for high scores */}
      <FireworksEffect isActive={showFireworks} />

      {/* Header */}
      <header className="relative z-10 border-b-2 border-border bg-background/80 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-3 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <BrainLogo size="sm" />
            <span className="font-display text-lg font-bold text-primary">
              CYBERBRAIN
            </span>
          </Link>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Trophy className="w-5 h-5 text-accent" />
              <span className="font-display text-lg text-accent">
                {sessionData?.totalScore || 0}
              </span>
            </div>
            <div className="text-right">
              <span className="font-mono text-sm text-muted-foreground flex items-center gap-2">
                <AnimatedAvatar avatarId={sessionData?.avatar || 'avatar-1'} size="sm" />
                {sessionData?.nickname}
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Timer Bar with Animation */}
      <TimerAnimation 
        timeLeft={timeLeft} 
        totalTime={currentQuestion?.time_seconds || 30} 
      />

      {/* Main Content */}
      <main className="relative z-10 flex-1 flex flex-col p-4 max-w-3xl mx-auto w-full">
        {/* Timer and Question Number */}
        <div className="flex items-center justify-between mb-4">
          <span className="font-mono text-sm text-muted-foreground">
            Savol {(sessionData?.currentQuestionIndex || 0) + 1}
          </span>
          <div className={`flex items-center gap-2 font-display text-2xl ${
            timeLeft <= 5 ? 'text-destructive animate-pulse' : 'text-accent'
          }`}>
            <Clock className="w-6 h-6" />
            {timeLeft}s
          </div>
        </div>

        {/* Question */}
        <CyberCard glow="primary" className="mb-6">
          <CyberCardContent className="py-6">
            {/* Question Image */}
            {currentQuestion.image_url && (
              <div className="mb-4">
                <QuestionImage 
                  src={currentQuestion.image_url} 
                  alt="Savol rasmi"
                  className="border-2 border-border"
                />
              </div>
            )}
            <h2 className="font-display text-xl md:text-2xl text-center text-foreground">
              {currentQuestion.question_text}
            </h2>
          </CyberCardContent>
        </CyberCard>

        {/* Answer Result Overlay - only shown after time runs out */}
        {showResult && answerResult && (
          <div className="mb-4 text-center animate-scale-in">
            <CyberCard glow={answerResult.isCorrect ? 'accent' : 'primary'}>
              <CyberCardContent className="py-4">
                <div className="flex items-center justify-center gap-3">
                  {answerResult.isCorrect ? (
                    <>
                      <CheckCircle className="w-8 h-8 text-accent animate-bounce" />
                      <span className="font-display text-xl text-accent">
                        To'g'ri! +{answerResult.pointsEarned} ball
                      </span>
                    </>
                  ) : (
                    <>
                      <XCircle className="w-8 h-8 text-destructive" />
                      <span className="font-display text-xl text-destructive">
                        Noto'g'ri
                      </span>
                    </>
                  )}
                </div>
                <p className="text-muted-foreground font-mono text-sm mt-2">
                  Keyingi savol kutilmoqda...
                </p>
              </CyberCardContent>
            </CyberCard>
          </div>
        )}

        {/* Waiting message after answering but before time runs out */}
        {hasAnswered && !showResult && (
          <div className="mb-4 text-center animate-fade-in">
            <CyberCard>
              <CyberCardContent className="py-4">
                <div className="flex items-center justify-center gap-3">
                  <CheckCircle className="w-6 h-6 text-primary" />
                  <span className="font-display text-lg text-foreground">
                    Javob qabul qilindi!
                  </span>
                </div>
                <p className="text-muted-foreground font-mono text-sm mt-2">
                  Vaqt tugashini kuting...
                </p>
              </CyberCardContent>
            </CyberCard>
          </div>
        )}

        {/* Options */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 flex-1">
          {currentQuestion.options.map((option, index) => {
            const isSelected = selectedOption === index;
            const isDisabled = hasAnswered || timeLeft <= 0;
            
            return (
              <CyberButton
                key={index}
                variant={isSelected ? optionColors[index % 4] : 'outline'}
                className={`h-auto min-h-20 p-4 text-left whitespace-normal transition-all duration-300 ${
                  isDisabled && !isSelected ? 'opacity-50' : ''
                } ${!isDisabled ? 'hover:scale-[1.02]' : ''}`}
                onClick={() => handleSelectOption(index)}
                disabled={isDisabled}
              >
                <div className="flex items-start gap-3 w-full">
                  <span className="font-display text-lg shrink-0">
                    {String.fromCharCode(65 + index)}.
                  </span>
                  <span className="font-mono text-sm md:text-base">
                    {option}
                  </span>
                </div>
              </CyberButton>
            );
          })}
        </div>

        {/* Time's up message */}
        {timeLeft <= 0 && !hasAnswered && !showResult && (
          <div className="mt-4 text-center animate-fade-in">
            <CyberCard>
              <CyberCardContent className="py-4">
                <p className="font-display text-lg text-destructive">
                  Vaqt tugadi!
                </p>
                <p className="text-muted-foreground font-mono text-sm mt-2">
                  Keyingi savol kutilmoqda...
                </p>
              </CyberCardContent>
            </CyberCard>
          </div>
        )}
      </main>
    </div>
  );
};

export default GamePlaying;
