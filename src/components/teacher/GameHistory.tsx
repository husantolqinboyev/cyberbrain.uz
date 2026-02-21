import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { CyberCard, CyberCardHeader, CyberCardTitle, CyberCardContent } from "@/components/ui/cyber-card";
import { CyberButton } from "@/components/ui/cyber-button";
import { History, Users, Trophy, Calendar, ChevronRight, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";

interface GameSession {
  id: string;
  pin_code: string;
  status: string;
  started_at: string | null;
  ended_at: string | null;
  created_at: string;
  block_title?: string;
  participant_count: number;
}

interface GameHistoryProps {
  userId: string;
}

export function GameHistory({ userId }: GameHistoryProps) {
  const [sessions, setSessions] = useState<GameSession[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchGameHistory();
  }, [userId]);

  const fetchGameHistory = async () => {
    // Fetch game sessions with block info
    const { data: sessionsData, error } = await supabase
      .from('game_sessions')
      .select(`
        id,
        pin_code,
        status,
        started_at,
        ended_at,
        created_at,
        block_id,
        quiz_blocks (title)
      `)
      .eq('teacher_id', userId)
      .order('created_at', { ascending: false })
      .limit(10);

    if (error || !sessionsData) {
      setIsLoading(false);
      return;
    }

    // Get participant counts for each session
    const sessionsWithCounts = await Promise.all(
      sessionsData.map(async (session) => {
        const { count } = await supabase
          .from('participants')
          .select('*', { count: 'exact', head: true })
          .eq('session_id', session.id);

        return {
          id: session.id,
          pin_code: session.pin_code,
          status: session.status,
          started_at: session.started_at,
          ended_at: session.ended_at,
          created_at: session.created_at,
          block_title: (session.quiz_blocks as any)?.title || "Noma'lum blok",
          participant_count: count || 0,
        };
      })
    );

    setSessions(sessionsWithCounts);
    setIsLoading(false);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'waiting': return 'text-secondary';
      case 'playing': return 'text-accent';
      case 'finished': return 'text-primary';
      default: return 'text-muted-foreground';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'waiting': return 'Kutilmoqda';
      case 'playing': return 'O\'ynalmoqda';
      case 'finished': return 'Tugadi';
      default: return status;
    }
  };

  if (isLoading) {
    return (
      <CyberCard>
        <CyberCardContent className="flex items-center justify-center py-8">
          <Loader2 className="w-6 h-6 text-primary animate-spin" />
        </CyberCardContent>
      </CyberCard>
    );
  }

  return (
    <CyberCard>
      <CyberCardHeader>
        <CyberCardTitle className="flex items-center gap-2">
          <History className="w-5 h-5" />
          So'nggi O'yinlar
        </CyberCardTitle>
      </CyberCardHeader>
      <CyberCardContent>
        {sessions.length === 0 ? (
          <p className="text-muted-foreground font-mono text-sm text-center py-4">
            Hali o'yin o'tkazilmagan
          </p>
        ) : (
          <div className="space-y-3">
            {sessions.map((session) => (
              <div
                key={session.id}
                className="flex items-center justify-between p-3 border-2 border-border hover:border-primary/50 transition-colors"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-display text-sm truncate">
                      {session.block_title}
                    </span>
                    <span className={`font-mono text-xs ${getStatusColor(session.status)}`}>
                      [{getStatusText(session.status)}]
                    </span>
                  </div>
                  <div className="flex items-center gap-4 text-xs text-muted-foreground font-mono">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      {format(new Date(session.created_at), 'dd.MM.yyyy HH:mm')}
                    </span>
                    <span className="flex items-center gap-1">
                      <Users className="w-3 h-3" />
                      {session.participant_count}
                    </span>
                    <span className="text-primary">#{session.pin_code}</span>
                  </div>
                </div>
                {session.status === 'finished' ? (
                  <Link to={`/teacher/results?session=${session.id}`}>
                    <CyberButton variant="ghost" size="sm">
                      <Trophy className="w-4 h-4" />
                      Natijalar
                    </CyberButton>
                  </Link>
                ) : session.status === 'waiting' || session.status === 'playing' ? (
                  <Link to={`/teacher/game?session=${session.id}`}>
                    <CyberButton variant="ghost" size="sm">
                      <ChevronRight className="w-4 h-4" />
                      Davom
                    </CyberButton>
                  </Link>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </CyberCardContent>
    </CyberCard>
  );
}
