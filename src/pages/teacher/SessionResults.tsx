import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { BrainLogo } from "@/components/BrainLogo";
import { CyberButton } from "@/components/ui/cyber-button";
import { CyberCard, CyberCardHeader, CyberCardTitle, CyberCardContent } from "@/components/ui/cyber-card";
import { 
  ArrowLeft, Trophy, Users, Clock, Target, CheckCircle, XCircle, 
  Loader2, BarChart3, Download, TrendingUp, Award
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface SessionInfo {
  id: string;
  pin_code: string;
  status: string;
  started_at: string | null;
  ended_at: string | null;
  block_title: string;
}

interface ParticipantResult {
  id: string;
  nickname: string;
  total_score: number;
  answers: {
    question_text: string;
    is_correct: boolean;
    points_earned: number;
    response_time_ms: number;
  }[];
}

interface QuestionStat {
  id: string;
  question_text: string;
  correct_count: number;
  wrong_count: number;
  avg_time_ms: number;
  total_answers: number;
}

const SessionResults = () => {
  const [searchParams] = useSearchParams();
  const sessionId = searchParams.get("session");
  const navigate = useNavigate();
  const { toast } = useToast();

  const [session, setSession] = useState<SessionInfo | null>(null);
  const [participants, setParticipants] = useState<ParticipantResult[]>([]);
  const [questionStats, setQuestionStats] = useState<QuestionStat[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!sessionId) {
      navigate("/teacher/dashboard");
      return;
    }
    fetchResults();
  }, [sessionId]);

  const fetchResults = async () => {
    try {
      // Get session with block info
      const { data: sessionData, error: sessionError } = await supabase
        .from('game_sessions')
        .select(`
          id, pin_code, status, started_at, ended_at, block_id,
          quiz_blocks(title)
        `)
        .eq('id', sessionId)
        .single();

      if (sessionError || !sessionData) {
        toast({ title: "Xato", description: "Sessiya topilmadi", variant: "destructive" });
        navigate("/teacher/dashboard");
        return;
      }

      setSession({
        ...sessionData,
        block_title: (sessionData.quiz_blocks as any)?.title || "Noma'lum"
      });

      // Get all participants with their answers
      const { data: participantsData } = await supabase
        .from('participants')
        .select('id, nickname, total_score')
        .eq('session_id', sessionId)
        .order('total_score', { ascending: false });

      if (participantsData) {
        // For each participant, get their answers
        const participantsWithAnswers = await Promise.all(
          participantsData.map(async (p) => {
            const { data: answersData } = await supabase
              .from('answers')
              .select(`
                is_correct, points_earned, response_time_ms, question_id,
                questions(question_text)
              `)
              .eq('participant_id', p.id);

            return {
              ...p,
              answers: (answersData || []).map((a: any) => ({
                question_text: a.questions?.question_text || '',
                is_correct: a.is_correct,
                points_earned: a.points_earned,
                response_time_ms: a.response_time_ms,
              }))
            };
          })
        );
        setParticipants(participantsWithAnswers);
      }

      // Get questions and calculate stats
      if (sessionData.block_id) {
        const { data: questionsData } = await supabase
          .from('questions')
          .select('id, question_text, order_index')
          .eq('block_id', sessionData.block_id)
          .order('order_index');

        if (questionsData) {
          const statsPromises = questionsData.map(async (q) => {
            const { data: answersData } = await supabase
              .from('answers')
              .select('is_correct, response_time_ms')
              .eq('question_id', q.id);

            const answers = answersData || [];
            const correctCount = answers.filter(a => a.is_correct).length;
            const totalTime = answers.reduce((sum, a) => sum + a.response_time_ms, 0);

            return {
              id: q.id,
              question_text: q.question_text,
              correct_count: correctCount,
              wrong_count: answers.length - correctCount,
              avg_time_ms: answers.length > 0 ? Math.round(totalTime / answers.length) : 0,
              total_answers: answers.length,
            };
          });

          const stats = await Promise.all(statsPromises);
          setQuestionStats(stats);
        }
      }
    } catch (err) {
      console.error('Error fetching results:', err);
      toast({ title: "Xato", description: "Ma'lumotlarni yuklashda xatolik", variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  const exportToCSV = () => {
    const headers = ["O'rin", "Ism", "Jami ball", "To'g'ri javoblar", "Noto'g'ri javoblar"];
    const rows = participants.map((p, i) => {
      const correct = p.answers.filter(a => a.is_correct).length;
      const wrong = p.answers.length - correct;
      return [i + 1, p.nickname, p.total_score, correct, wrong].join(",");
    });

    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `results_${session?.pin_code || 'session'}.csv`;
    link.click();
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background cyber-grid flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
      </div>
    );
  }

  const totalCorrect = participants.reduce((sum, p) => sum + p.answers.filter(a => a.is_correct).length, 0);
  const totalAnswers = participants.reduce((sum, p) => sum + p.answers.length, 0);
  const avgScore = participants.length > 0 
    ? Math.round(participants.reduce((sum, p) => sum + p.total_score, 0) / participants.length)
    : 0;
  const gameDuration = session?.started_at && session?.ended_at
    ? Math.round((new Date(session.ended_at).getTime() - new Date(session.started_at).getTime()) / 60000)
    : 0;

  return (
    <div className="min-h-screen bg-background cyber-grid">
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-20 right-20 w-64 h-64 bg-accent/5 rounded-full blur-3xl animate-float" />
        <div className="absolute bottom-20 left-20 w-96 h-96 bg-primary/5 rounded-full blur-3xl animate-float" style={{ animationDelay: "-3s" }} />
      </div>

      <header className="relative z-10 border-b-2 border-border bg-background/80 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3">
            <BrainLogo size="sm" />
            <span className="font-display text-xl font-bold text-primary text-glow-primary">
              CYBERBRAIN
            </span>
          </Link>
          <Link to="/teacher/dashboard">
            <CyberButton variant="ghost" size="sm">
              <ArrowLeft className="w-4 h-4" />
              Dashboard
            </CyberButton>
          </Link>
        </div>
      </header>

      <main className="relative z-10 container mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="font-display text-3xl font-bold uppercase">
              <span className="text-primary">O'yin</span>{" "}
              <span className="text-foreground">Natijalari</span>
            </h1>
            <p className="font-mono text-muted-foreground mt-2">
              {session?.block_title} • PIN: {session?.pin_code}
            </p>
          </div>
          <CyberButton onClick={exportToCSV} variant="secondary">
            <Download className="w-4 h-4" />
            CSV Eksport
          </CyberButton>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <CyberCard>
            <CyberCardContent className="py-4 text-center">
              <Users className="w-8 h-8 text-primary mx-auto mb-2" />
              <p className="font-display text-2xl font-bold text-foreground">{participants.length}</p>
              <p className="font-mono text-sm text-muted-foreground">Ishtirokchilar</p>
            </CyberCardContent>
          </CyberCard>
          
          <CyberCard>
            <CyberCardContent className="py-4 text-center">
              <Target className="w-8 h-8 text-accent mx-auto mb-2" />
              <p className="font-display text-2xl font-bold text-foreground">
                {totalAnswers > 0 ? Math.round((totalCorrect / totalAnswers) * 100) : 0}%
              </p>
              <p className="font-mono text-sm text-muted-foreground">To'g'ri javoblar</p>
            </CyberCardContent>
          </CyberCard>
          
          <CyberCard>
            <CyberCardContent className="py-4 text-center">
              <TrendingUp className="w-8 h-8 text-secondary mx-auto mb-2" />
              <p className="font-display text-2xl font-bold text-foreground">{avgScore}</p>
              <p className="font-mono text-sm text-muted-foreground">O'rtacha ball</p>
            </CyberCardContent>
          </CyberCard>
          
          <CyberCard>
            <CyberCardContent className="py-4 text-center">
              <Clock className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
              <p className="font-display text-2xl font-bold text-foreground">{gameDuration} daq</p>
              <p className="font-mono text-sm text-muted-foreground">Davomiyligi</p>
            </CyberCardContent>
          </CyberCard>
        </div>

        <div className="grid lg:grid-cols-2 gap-8">
          {/* Leaderboard */}
          <CyberCard glow="accent">
            <CyberCardHeader>
              <CyberCardTitle className="flex items-center gap-2">
                <Trophy className="w-5 h-5" />
                Reyting Jadvali
              </CyberCardTitle>
            </CyberCardHeader>
            <CyberCardContent>
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {participants.map((p, index) => {
                  const correct = p.answers.filter(a => a.is_correct).length;
                  return (
                    <div 
                      key={p.id}
                      className={`flex items-center justify-between p-3 border-2 ${
                        index < 3 ? 'border-accent bg-accent/5' : 'border-border'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className={`font-display text-lg w-8 ${
                          index === 0 ? 'text-yellow-500' :
                          index === 1 ? 'text-gray-400' :
                          index === 2 ? 'text-amber-600' :
                          'text-muted-foreground'
                        }`}>
                          {index === 0 && <Award className="w-6 h-6" />}
                          {index === 1 && <Award className="w-5 h-5" />}
                          {index === 2 && <Award className="w-5 h-5" />}
                          {index > 2 && `#${index + 1}`}
                        </span>
                        <div>
                          <span className="font-mono">{p.nickname}</span>
                          <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <CheckCircle className="w-3 h-3 text-accent" />
                            <span>{correct}</span>
                            <XCircle className="w-3 h-3 text-destructive" />
                            <span>{p.answers.length - correct}</span>
                          </div>
                        </div>
                      </div>
                      <span className="font-display text-xl text-primary">{p.total_score}</span>
                    </div>
                  );
                })}
                
                {participants.length === 0 && (
                  <p className="text-center text-muted-foreground font-mono py-8">
                    Ishtirokchilar yo'q
                  </p>
                )}
              </div>
            </CyberCardContent>
          </CyberCard>

          {/* Question Statistics */}
          <CyberCard glow="secondary">
            <CyberCardHeader>
              <CyberCardTitle className="flex items-center gap-2">
                <BarChart3 className="w-5 h-5" />
                Savol Statistikasi
              </CyberCardTitle>
            </CyberCardHeader>
            <CyberCardContent>
              <div className="space-y-4 max-h-96 overflow-y-auto">
                {questionStats.map((q, index) => {
                  const correctPercent = q.total_answers > 0 
                    ? Math.round((q.correct_count / q.total_answers) * 100) 
                    : 0;
                  
                  return (
                    <div key={q.id} className="border-2 border-border p-3">
                      <div className="flex items-start justify-between mb-2">
                        <span className="font-mono text-sm text-muted-foreground">Savol {index + 1}</span>
                        <span className={`font-display text-sm ${
                          correctPercent >= 70 ? 'text-accent' : 
                          correctPercent >= 40 ? 'text-secondary' : 'text-destructive'
                        }`}>
                          {correctPercent}% to'g'ri
                        </span>
                      </div>
                      <p className="font-mono text-sm mb-2 line-clamp-2">{q.question_text}</p>
                      
                      {/* Progress bar */}
                      <div className="h-2 bg-muted overflow-hidden">
                        <div 
                          className={`h-full transition-all ${
                            correctPercent >= 70 ? 'bg-accent' : 
                            correctPercent >= 40 ? 'bg-secondary' : 'bg-destructive'
                          }`}
                          style={{ width: `${correctPercent}%` }}
                        />
                      </div>
                      
                      <div className="flex items-center justify-between mt-2 text-xs text-muted-foreground font-mono">
                        <span>
                          <CheckCircle className="w-3 h-3 inline text-accent" /> {q.correct_count} / 
                          <XCircle className="w-3 h-3 inline text-destructive ml-2" /> {q.wrong_count}
                        </span>
                        <span>
                          <Clock className="w-3 h-3 inline" /> {(q.avg_time_ms / 1000).toFixed(1)}s
                        </span>
                      </div>
                    </div>
                  );
                })}
                
                {questionStats.length === 0 && (
                  <p className="text-center text-muted-foreground font-mono py-8">
                    Statistika mavjud emas
                  </p>
                )}
              </div>
            </CyberCardContent>
          </CyberCard>
        </div>

        {/* Detailed Table */}
        <CyberCard className="mt-8">
          <CyberCardHeader>
            <CyberCardTitle>Batafsil Natijalar</CyberCardTitle>
          </CyberCardHeader>
          <CyberCardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="font-display">O'rin</TableHead>
                    <TableHead className="font-display">Ism</TableHead>
                    <TableHead className="font-display text-center">Jami ball</TableHead>
                    <TableHead className="font-display text-center">To'g'ri</TableHead>
                    <TableHead className="font-display text-center">Noto'g'ri</TableHead>
                    <TableHead className="font-display text-center">Aniqlik</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {participants.map((p, index) => {
                    const correct = p.answers.filter(a => a.is_correct).length;
                    const wrong = p.answers.length - correct;
                    const accuracy = p.answers.length > 0 ? Math.round((correct / p.answers.length) * 100) : 0;
                    
                    return (
                      <TableRow key={p.id}>
                        <TableCell className="font-display">{index + 1}</TableCell>
                        <TableCell className="font-mono">{p.nickname}</TableCell>
                        <TableCell className="text-center font-display text-primary">{p.total_score}</TableCell>
                        <TableCell className="text-center text-accent">{correct}</TableCell>
                        <TableCell className="text-center text-destructive">{wrong}</TableCell>
                        <TableCell className="text-center">{accuracy}%</TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </CyberCardContent>
        </CyberCard>
      </main>
    </div>
  );
};

export default SessionResults;
