 import { useState, useEffect, useCallback, useRef } from "react";
 import { Users, Wifi, WifiOff } from "lucide-react";
 import { supabase } from "@/integrations/supabase/client";
 import { AnimatedAvatar } from "./AvatarSelector";
 
 interface Participant {
   id: string;
   nickname: string;
   avatar: string | null;
   joined_at: string;
 }
 
 interface WaitingPlayersListProps {
   sessionId: string;
   currentParticipantId?: string;
 }
 
 export function WaitingPlayersList({ sessionId, currentParticipantId }: WaitingPlayersListProps) {
   const [participants, setParticipants] = useState<Participant[]>([]);
   const [isConnected, setIsConnected] = useState(true);
   const pollIntervalRef = useRef<number>(2000);
   const timeoutRef = useRef<NodeJS.Timeout | null>(null);
 
   const fetchParticipants = useCallback(async () => {
     try {
       const response = await supabase.functions.invoke('game-session', {
         body: { action: 'get-participants', participantId: sessionId }
       });
 
       if (response.data?.success && response.data?.participants) {
         // Deduplicate by id
         const uniqueParticipants = response.data.participants.reduce((acc: Participant[], p: Participant) => {
           if (!acc.find(existing => existing.id === p.id)) {
             acc.push(p);
           }
           return acc;
         }, [] as Participant[]);
         
         setParticipants(uniqueParticipants);
         setIsConnected(true);
         pollIntervalRef.current = 2000; // Reset on success
       }
     } catch (error) {
       console.error('Failed to fetch participants:', error);
       setIsConnected(false);
       pollIntervalRef.current = Math.min(pollIntervalRef.current * 1.5, 10000);
     }
   }, [sessionId]);
 
   useEffect(() => {
     if (!sessionId) return;
 
     // Initial fetch
     fetchParticipants();
 
     // Realtime subscription
     const channel = supabase
       .channel(`waiting-players-${sessionId}`)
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
       .subscribe((status) => {
         console.log('Waiting players subscription:', status);
         setIsConnected(status === 'SUBSCRIBED');
       });
 
     // Polling backup
     const poll = () => {
       fetchParticipants();
       timeoutRef.current = setTimeout(poll, pollIntervalRef.current);
     };
     timeoutRef.current = setTimeout(poll, pollIntervalRef.current);
 
     return () => {
       supabase.removeChannel(channel);
       if (timeoutRef.current) clearTimeout(timeoutRef.current);
     };
   }, [sessionId, fetchParticipants]);
 
   return (
     <div className="bg-muted/50 p-4 border-2 border-border">
       <div className="flex items-center justify-between mb-4">
         <div className="flex items-center gap-2">
           <Users className="w-5 h-5 text-accent" />
           <span className="font-display text-sm uppercase text-muted-foreground">
             O'yinchilar ({participants.length})
           </span>
         </div>
         {isConnected ? (
           <Wifi className="w-4 h-4 text-accent animate-pulse" />
         ) : (
           <WifiOff className="w-4 h-4 text-destructive" />
         )}
       </div>
 
       <div className="flex flex-wrap gap-3 max-h-48 overflow-y-auto">
         {participants.map((p) => (
           <div
             key={p.id}
             className={`flex items-center gap-2 px-3 py-2 bg-background border-2 transition-all duration-300 ${
               p.id === currentParticipantId 
                 ? 'border-accent shadow-lg scale-105' 
                 : 'border-border'
             }`}
           >
             <AnimatedAvatar avatarId={p.avatar || 'avatar-1'} size="sm" />
             <span className={`font-mono text-sm ${
               p.id === currentParticipantId ? 'text-accent font-bold' : 'text-foreground'
             }`}>
               {p.nickname}
               {p.id === currentParticipantId && ' (Siz)'}
             </span>
           </div>
         ))}
 
         {participants.length === 0 && (
           <p className="text-muted-foreground font-mono text-sm text-center w-full py-4">
             Boshqa o'yinchilar kutilmoqda...
           </p>
         )}
       </div>
     </div>
   );
 }