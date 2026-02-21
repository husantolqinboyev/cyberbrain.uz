import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { BrainLogo } from "@/components/BrainLogo";
import { CyberButton } from "@/components/ui/cyber-button";
import { CyberCard, CyberCardHeader, CyberCardTitle, CyberCardContent } from "@/components/ui/cyber-card";
import { Trophy, Medal, CheckCircle, XCircle, Loader2, Home, RotateCcw, Target, Zap, Clock } from "lucide-react";
import { useGameSession } from "@/hooks/useGameSession";
import { supabase } from "@/integrations/supabase/client";
import { GameAnimations, ConfettiEffect } from "@/components/game/GameAnimations";
import { AnimatedAvatar } from "@/components/game/AvatarSelector";
import { 
  CelebrationStars, 
  AnimatedRankBadge, 
  AnimatedScore,
  useAnimatedCounter 
} from "@/components/game/ResultsAnimations";

interface AnswerResult {
  question_text: string;
  selected_option: number;
  correct_option: number;
  is_correct: boolean;
  points_earned: number;
  options: string[];
}

interface RankingEntry {
  nickname: string;
  total_score: number;
  rank: number;
  avatar?: string | null;
}

const GameResults = () => {
  const navigate = useNavigate();
  const { sessionData, isLoading: sessionLoading, leaveSession, checkSession } = useGameSession();
  
  const [answers, setAnswers] = useState<AnswerResult[]>([]);
  const [rankings, setRankings] = useState<RankingEntry[]>([]);
  const [myRank, setMyRank] = useState<number>(0);
  const [isLoading, setIsLoading] = useState(true);
  const [showConfetti, setShowConfetti] = useState(false);
  const [blockTheme, setBlockTheme] = useState<string | undefined>();

  useEffect(() => {
    if (!sessionData && !sessionLoading) {
      checkSession();
    }
  }, [sessionData, sessionLoading, checkSession]);

  useEffect(() => {
    if (!sessionLoading && !sessionData) {
      navigate('/play');
      return;
    }

    if (sessionData) {
      fetchResults();
    }
  }, [sessionData, sessionLoading, navigate]);

  const fetchResults = async () => {
    if (!sessionData?.sessionId || !sessionData?.participantId) return;

    try {
      // Fetch block theme for animations
      const { data: gameSession } = await supabase
        .from('game_sessions')
        .select('block_id, quiz_blocks(theme, title)')
        .eq('id', sessionData.sessionId)
        .single();

      if (gameSession?.quiz_blocks) {
        const blocks = gameSession.quiz_blocks as { theme?: string; title?: string };
        setBlockTheme(blocks.theme || blocks.title);
      }

      // Fetch all answers for this participant with question details
      const { data: answersData } = await supabase
        .from('answers')
        .select(`
          selected_option,
          is_correct,
          points_earned,
          question_id
        `)
        .eq('participant_id', sessionData.participantId);

      if (answersData) {
        // Fetch question details for each answer
        const questionIds = answersData.map(a => a.question_id);
        const { data: questionsData } = await supabase
          .from('questions')
          .select('id, question_text, options, correct_option, order_index')
          .in('id', questionIds)
          .order('order_index');

        if (questionsData) {
          const results: AnswerResult[] = answersData.map(answer => {
            const question = questionsData.find(q => q.id === answer.question_id);
            return {
              question_text: question?.question_text || '',
              selected_option: answer.selected_option,
              correct_option: question?.correct_option || 0,
              is_correct: answer.is_correct,
              points_earned: answer.points_earned,
              options: Array.isArray(question?.options) ? question.options as string[] : []
            };
          });
          
          // Sort by question order
          results.sort((a, b) => {
            const qA = questionsData.find(q => q.question_text === a.question_text);
            const qB = questionsData.find(q => q.question_text === b.question_text);
            return (qA?.order_index || 0) - (qB?.order_index || 0);
          });

          setAnswers(results);
        }
      }

      // Fetch rankings
      const { data: participantsData } = await supabase
        .from('participants')
        .select('id, nickname, total_score, avatar')
        .eq('session_id', sessionData.sessionId)
        .order('total_score', { ascending: false });

      if (participantsData) {
        const rankedParticipants = participantsData.map((p, index) => ({
          nickname: p.nickname,
          total_score: p.total_score,
          rank: index + 1,
          avatar: p.avatar
        }));
        setRankings(rankedParticipants);

        const myPosition = rankedParticipants.findIndex(p => p.nickname === sessionData.nickname);
        setMyRank(myPosition + 1);
        
        // Show confetti for top 3
        if (myPosition < 3) {
          setTimeout(() => setShowConfetti(true), 1000);
        }
      }
    } catch (err) {
      console.error('Error fetching results:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handlePlayAgain = async () => {
    await leaveSession();
    navigate('/play');
  };

  const handleGoHome = async () => {
    await leaveSession();
    navigate('/');
  };

  if (isLoading || sessionLoading) {
    return (
      <div className="min-h-screen bg-background cyber-grid flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
      </div>
    );
  }

  const correctCount = answers.filter(a => a.is_correct).length;
  const totalScore = sessionData?.totalScore || answers.reduce((sum, a) => sum + a.points_earned, 0);
  const accuracy = answers.length > 0 ? Math.round((correctCount / answers.length) * 100) : 0;

  const getRankIcon = (rank: number) => {
    if (rank === 1) return <Trophy className="w-6 h-6 text-yellow-500" />;
    if (rank === 2) return <Medal className="w-6 h-6 text-gray-400" />;
    if (rank === 3) return <Medal className="w-6 h-6 text-amber-600" />;
    return null;
  };

  const getRankColor = (rank: number) => {
    if (rank === 1) return 'text-yellow-500';
    if (rank === 2) return 'text-gray-400';
    if (rank === 3) return 'text-amber-600';
    return 'text-foreground';
  };

  return (
    <div className="min-h-screen bg-background cyber-grid">
      {/* Theme-based animations */}
      <GameAnimations theme={blockTheme} isActive={true} />
      
      {/* Celebration effects */}
      <ConfettiEffect isActive={showConfetti} />
      <CelebrationStars isActive={!isLoading} rank={myRank} />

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

      <main className="relative z-10 container mx-auto px-4 py-8 max-w-3xl">
        {/* Animated Rank Display */}
        <CyberCard glow={myRank <= 3 ? 'accent' : 'primary'} className="mb-8 text-center overflow-hidden">
          <CyberCardContent className="py-8">
            <div className="flex justify-center mb-6">
              <AnimatedRankBadge rank={myRank} />
            </div>
            
            <h1 className="font-display text-2xl uppercase mb-2 animate-fade-in">
              {myRank === 1 ? "G'olib!" : myRank <= 3 ? "Ajoyib!" : "O'yin Tugadi!"}
            </h1>
            
            <p className="text-muted-foreground font-mono mb-6">
              <span className="flex items-center justify-center gap-2">
                <AnimatedAvatar avatarId={sessionData?.avatar || 'avatar-1'} size="lg" />
                {sessionData?.nickname}
              </span>
            </p>

            {/* Animated Stats Grid */}
            <div className="grid grid-cols-3 gap-4 mb-6">
              <div className="bg-muted/50 border-2 border-border p-4 text-center animate-fade-in" style={{ animationDelay: '0.3s' }}>
                <div className="flex justify-center mb-2 text-primary">
                  <Target className="w-6 h-6" />
                </div>
                <AnimatedScore score={accuracy} label="Aniqlik %" />
              </div>
              
              <div className="bg-muted/50 border-2 border-border p-4 text-center animate-fade-in" style={{ animationDelay: '0.5s' }}>
                <div className="flex justify-center mb-2 text-accent">
                  <Zap className="w-6 h-6" />
                </div>
                <AnimatedScore score={totalScore} label="Umumiy Ball" />
              </div>
              
              <div className="bg-muted/50 border-2 border-border p-4 text-center animate-fade-in" style={{ animationDelay: '0.7s' }}>
                <div className="flex justify-center mb-2 text-secondary">
                  <CheckCircle className="w-6 h-6" />
                </div>
                <p className="font-display text-3xl font-bold text-secondary">
                  {correctCount}/{answers.length}
                </p>
                <p className="text-muted-foreground font-mono text-sm">To'g'ri</p>
              </div>
            </div>

            <div className="flex justify-center gap-4">
              <CyberButton onClick={handlePlayAgain} variant="secondary">
                <RotateCcw className="w-4 h-4" />
                Yana O'ynash
              </CyberButton>
              <CyberButton onClick={handleGoHome} variant="outline">
                <Home className="w-4 h-4" />
                Bosh Sahifa
              </CyberButton>
            </div>
          </CyberCardContent>
        </CyberCard>

        {/* Animated Leaderboard */}
        <CyberCard glow="secondary" className="mb-8 animate-fade-in" style={{ animationDelay: '0.5s' }}>
          <CyberCardHeader>
            <CyberCardTitle className="flex items-center gap-2">
              <Trophy className="w-5 h-5" />
              Reyting
            </CyberCardTitle>
          </CyberCardHeader>
          <CyberCardContent>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {rankings.map((entry, index) => (
                <div
                  key={entry.nickname}
                  className={`flex items-center justify-between p-3 border-2 transition-all duration-300 animate-fade-in ${
                    entry.nickname === sessionData?.nickname
                      ? 'border-accent bg-accent/10 scale-[1.02]'
                      : entry.rank <= 3
                      ? 'border-primary/50 bg-primary/5'
                      : 'border-border'
                  }`}
                  style={{ animationDelay: `${0.8 + index * 0.1}s` }}
                >
                  <div className="flex items-center gap-3">
                    <span className={`font-display text-lg w-8 ${getRankColor(entry.rank)}`}>
                      {entry.rank <= 3 ? getRankIcon(entry.rank) : `#${entry.rank}`}
                    </span>
                    <AnimatedAvatar avatarId={entry.avatar || 'avatar-1'} size="sm" />
                    <span className="font-mono">
                      {entry.nickname}
                      {entry.nickname === sessionData?.nickname && (
                        <span className="text-accent ml-2">(Siz)</span>
                      )}
                    </span>
                  </div>
                  <span className="font-display text-lg text-primary">
                    {entry.total_score}
                  </span>
                </div>
              ))}
            </div>
          </CyberCardContent>
        </CyberCard>

        {/* Answer Details with Animation */}
        <CyberCard className="animate-fade-in" style={{ animationDelay: '1s' }}>
          <CyberCardHeader>
            <CyberCardTitle>Javoblar Tafsiloti</CyberCardTitle>
          </CyberCardHeader>
          <CyberCardContent>
            <div className="space-y-4">
              {answers.map((answer, index) => (
                <div 
                  key={index} 
                  className={`border-2 p-4 transition-all duration-300 animate-fade-in ${
                    answer.is_correct ? 'border-accent/50 bg-accent/5' : 'border-destructive/50 bg-destructive/5'
                  }`}
                  style={{ animationDelay: `${1.2 + index * 0.1}s` }}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-2">
                      {answer.is_correct ? (
                        <CheckCircle className="w-5 h-5 text-accent shrink-0" />
                      ) : (
                        <XCircle className="w-5 h-5 text-destructive shrink-0" />
                      )}
                      <span className="font-mono text-sm text-muted-foreground">
                        Savol {index + 1}
                      </span>
                    </div>
                    <span className={`font-display ${answer.is_correct ? 'text-accent' : 'text-destructive'}`}>
                      +{answer.points_earned}
                    </span>
                  </div>
                  <p className="font-display text-sm mb-3">{answer.question_text}</p>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div className={`p-2 border ${
                      answer.selected_option === answer.correct_option
                        ? 'border-accent bg-accent/10'
                        : 'border-destructive bg-destructive/10'
                    }`}>
                      <span className="text-muted-foreground font-mono text-xs">Sizning javob:</span>
                      <p className="font-mono">{answer.options[answer.selected_option] || '-'}</p>
                    </div>
                    {!answer.is_correct && (
                      <div className="p-2 border border-accent bg-accent/10">
                        <span className="text-muted-foreground font-mono text-xs">To'g'ri javob:</span>
                        <p className="font-mono">{answer.options[answer.correct_option] || '-'}</p>
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {answers.length === 0 && (
                <p className="text-center text-muted-foreground font-mono py-8">
                  Javoblar topilmadi
                </p>
              )}
            </div>
          </CyberCardContent>
        </CyberCard>
      </main>
    </div>
  );
};

export default GameResults;
