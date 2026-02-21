import { useState, useEffect } from "react";
import { CyberCard, CyberCardHeader, CyberCardTitle, CyberCardContent } from "@/components/ui/cyber-card";
import { Trophy, TrendingUp, TrendingDown, Minus, Crown, Medal } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { AnimatedAvatar } from "@/components/game/AvatarSelector";

interface Participant {
  id: string;
  nickname: string;
  total_score: number;
  previous_rank?: number;
  avatar?: string | null;
}

interface LiveLeaderboardProps {
  sessionId: string;
}

export function LiveLeaderboard({ sessionId }: LiveLeaderboardProps) {
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [previousRanks, setPreviousRanks] = useState<Map<string, number>>(new Map());
  const [animatingIds, setAnimatingIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    fetchParticipants();

    // Subscribe to real-time updates
    const channel = supabase
      .channel(`leaderboard-${sessionId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'participants',
          filter: `session_id=eq.${sessionId}`
        },
        () => {
          fetchParticipants();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [sessionId]);

  const fetchParticipants = async () => {
    const { data } = await supabase
      .from('participants')
      .select('id, nickname, total_score, avatar')
      .eq('session_id', sessionId)
      .order('total_score', { ascending: false });

    if (data) {
      // Calculate rank changes
      const newRanks = new Map<string, number>();
      const changedIds = new Set<string>();

      data.forEach((p, index) => {
        newRanks.set(p.id, index + 1);
        const prevRank = previousRanks.get(p.id);
        if (prevRank !== undefined && prevRank !== index + 1) {
          changedIds.add(p.id);
        }
      });

      // Animate changed positions
      if (changedIds.size > 0) {
        setAnimatingIds(changedIds);
        setTimeout(() => setAnimatingIds(new Set()), 1000);
      }

      setParticipants(data.map((p, index) => ({
        ...p,
        previous_rank: previousRanks.get(p.id)
      })));
      
      setPreviousRanks(newRanks);
    }
  };

  const getRankChange = (participant: Participant, currentRank: number) => {
    if (participant.previous_rank === undefined) return null;
    const change = participant.previous_rank - currentRank;
    if (change > 0) return { direction: 'up', value: change };
    if (change < 0) return { direction: 'down', value: Math.abs(change) };
    return null;
  };

  const getRankIcon = (rank: number) => {
    if (rank === 1) return <Crown className="w-5 h-5 text-yellow-500" />;
    if (rank === 2) return <Medal className="w-5 h-5 text-gray-400" />;
    if (rank === 3) return <Medal className="w-5 h-5 text-amber-600" />;
    return null;
  };

  const getRankBackground = (rank: number) => {
    if (rank === 1) return 'bg-gradient-to-r from-yellow-500/20 to-transparent border-yellow-500/50';
    if (rank === 2) return 'bg-gradient-to-r from-gray-400/20 to-transparent border-gray-400/50';
    if (rank === 3) return 'bg-gradient-to-r from-amber-600/20 to-transparent border-amber-600/50';
    return 'border-border';
  };

  return (
    <CyberCard glow="accent">
      <CyberCardHeader>
        <CyberCardTitle className="flex items-center gap-2">
          <Trophy className="w-5 h-5 text-accent" />
          Live Reyting
        </CyberCardTitle>
      </CyberCardHeader>
      <CyberCardContent>
        <div className="space-y-2 max-h-[400px] overflow-y-auto">
          {participants.length === 0 ? (
            <p className="text-muted-foreground font-mono text-sm text-center py-8">
              Ishtirokchilar kutilmoqda...
            </p>
          ) : (
            participants.map((p, index) => {
              const rank = index + 1;
              const change = getRankChange(p, rank);
              const isAnimating = animatingIds.has(p.id);

              return (
                <div
                  key={p.id}
                  className={`flex items-center justify-between p-3 border-2 transition-all duration-300 ${getRankBackground(rank)} ${
                    isAnimating ? 'scale-105 shadow-lg' : ''
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-2 w-12">
                      {getRankIcon(rank) || (
                        <span className="font-display text-lg text-muted-foreground w-6">
                          {rank}
                        </span>
                      )}
                      {change && (
                        <span className={`text-xs ${change.direction === 'up' ? 'text-accent' : 'text-destructive'}`}>
                          {change.direction === 'up' ? (
                            <TrendingUp className="w-3 h-3" />
                          ) : (
                            <TrendingDown className="w-3 h-3" />
                          )}
                        </span>
                      )}
                    </div>
                    <AnimatedAvatar avatarId={p.avatar || 'avatar-1'} size="sm" />
                    <span className={`font-mono ${rank <= 3 ? 'text-foreground font-semibold' : 'text-muted-foreground'}`}>
                      {p.nickname}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`font-display text-lg ${
                      rank === 1 ? 'text-yellow-500' :
                      rank === 2 ? 'text-gray-400' :
                      rank === 3 ? 'text-amber-600' :
                      'text-primary'
                    }`}>
                      {p.total_score}
                    </span>
                    <span className="text-xs text-muted-foreground font-mono">ball</span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </CyberCardContent>
    </CyberCard>
  );
}
