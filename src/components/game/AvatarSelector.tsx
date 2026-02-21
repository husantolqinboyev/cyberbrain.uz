import { cn } from '@/lib/utils';

// Emoji-based avatars for quick selection with animations
const AVATARS = [
  { id: 'robot', emoji: '🤖', label: 'Robot', animation: 'animate-bounce-slow' },
  { id: 'alien', emoji: '👽', label: 'Alien', animation: 'animate-float' },
  { id: 'ninja', emoji: '🥷', label: 'Ninja', animation: 'animate-shake' },
  { id: 'wizard', emoji: '🧙', label: 'Sehrgar', animation: 'animate-sparkle' },
  { id: 'astronaut', emoji: '👨‍🚀', label: 'Kosmonavt', animation: 'animate-float' },
  { id: 'scientist', emoji: '👨‍🔬', label: 'Olim', animation: 'animate-pulse-glow' },
  { id: 'cat', emoji: '🐱', label: 'Mushuk', animation: 'animate-wiggle' },
  { id: 'fox', emoji: '🦊', label: 'Tulki', animation: 'animate-bounce-slow' },
  { id: 'dragon', emoji: '🐉', label: 'Ajdaho', animation: 'animate-fire' },
  { id: 'unicorn', emoji: '🦄', label: 'Unicorn', animation: 'animate-rainbow' },
  { id: 'ghost', emoji: '👻', label: 'Arvoh', animation: 'animate-ghost' },
  { id: 'panda', emoji: '🐼', label: 'Panda', animation: 'animate-wobble' },
];

interface AvatarSelectorProps {
  selectedAvatar: string | null;
  onSelect: (avatarId: string) => void;
  className?: string;
}

export const AvatarSelector = ({ selectedAvatar, onSelect, className }: AvatarSelectorProps) => {
  return (
    <div className={cn("space-y-3", className)}>
      <label className="block text-sm font-mono text-muted-foreground">
        Avatar tanlang
      </label>
      <div className="grid grid-cols-4 gap-2">
        {AVATARS.map((avatar, index) => (
          <button
            key={avatar.id}
            type="button"
            onClick={() => onSelect(avatar.id)}
            className={cn(
              "flex flex-col items-center justify-center p-2 rounded-lg border-2 transition-all duration-200",
              "hover:scale-110 hover:border-primary/50",
              selectedAvatar === avatar.id
                ? "border-primary bg-primary/10 shadow-[0_0_15px_hsl(var(--primary)/0.4)]"
                : "border-border bg-card hover:bg-muted/50"
            )}
            title={avatar.label}
            style={{ animationDelay: `${index * 0.1}s` }}
          >
            <span className={cn("text-2xl", avatar.animation)}>
              {avatar.emoji}
            </span>
            <span className="text-[10px] font-mono text-muted-foreground mt-1 truncate w-full text-center">
              {avatar.label}
            </span>
          </button>
        ))}
      </div>
      
      {/* Animation styles */}
      <style>{`
        @keyframes bounce-slow {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-5px); }
        }
        @keyframes float {
          0%, 100% { transform: translateY(0) rotate(0deg); }
          25% { transform: translateY(-3px) rotate(2deg); }
          75% { transform: translateY(3px) rotate(-2deg); }
        }
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-2px); }
          75% { transform: translateX(2px); }
        }
        @keyframes sparkle {
          0%, 100% { filter: brightness(1); transform: scale(1); }
          50% { filter: brightness(1.3); transform: scale(1.1); }
        }
        @keyframes pulse-glow {
          0%, 100% { filter: drop-shadow(0 0 2px rgba(255,255,255,0.5)); }
          50% { filter: drop-shadow(0 0 8px rgba(255,255,255,0.8)); }
        }
        @keyframes wiggle {
          0%, 100% { transform: rotate(0deg); }
          25% { transform: rotate(-5deg); }
          75% { transform: rotate(5deg); }
        }
        @keyframes fire {
          0%, 100% { transform: scale(1) translateY(0); filter: brightness(1); }
          50% { transform: scale(1.05) translateY(-2px); filter: brightness(1.2); }
        }
        @keyframes rainbow {
          0% { filter: hue-rotate(0deg); }
          100% { filter: hue-rotate(360deg); }
        }
        @keyframes ghost {
          0%, 100% { opacity: 1; transform: translateY(0); }
          50% { opacity: 0.7; transform: translateY(-4px); }
        }
        @keyframes wobble {
          0%, 100% { transform: rotate(0deg) scale(1); }
          25% { transform: rotate(-3deg) scale(0.98); }
          75% { transform: rotate(3deg) scale(1.02); }
        }
        .animate-bounce-slow { animation: bounce-slow 1.5s ease-in-out infinite; }
        .animate-float { animation: float 2s ease-in-out infinite; }
        .animate-shake { animation: shake 0.5s ease-in-out infinite; }
        .animate-sparkle { animation: sparkle 1.5s ease-in-out infinite; }
        .animate-pulse-glow { animation: pulse-glow 2s ease-in-out infinite; }
        .animate-wiggle { animation: wiggle 0.8s ease-in-out infinite; }
        .animate-fire { animation: fire 0.6s ease-in-out infinite; }
        .animate-rainbow { animation: rainbow 3s linear infinite; }
        .animate-ghost { animation: ghost 2s ease-in-out infinite; }
        .animate-wobble { animation: wobble 1.2s ease-in-out infinite; }
      `}</style>
    </div>
  );
};

// Export avatars list for use elsewhere
export const AVATAR_LIST = AVATARS;

// Helper to get avatar by ID
export const getAvatarById = (id: string | null) => {
  if (!id) return null;
  return AVATARS.find(a => a.id === id) || null;
};

// Animated Avatar Display component for showing avatar in game
interface AnimatedAvatarProps {
  avatarId: string | null;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  showGlow?: boolean;
}

export const AnimatedAvatar = ({ avatarId, size = 'md', className, showGlow = true }: AnimatedAvatarProps) => {
  const avatar = getAvatarById(avatarId);
  if (!avatar) return null;

  const sizeClasses = {
    sm: 'text-xl w-8 h-8',
    md: 'text-3xl w-12 h-12',
    lg: 'text-5xl w-16 h-16',
  };

  return (
    <div 
      className={cn(
        "flex items-center justify-center rounded-full",
        sizeClasses[size],
        showGlow && "shadow-[0_0_15px_hsl(var(--primary)/0.4)]",
        className
      )}
    >
      <span className={avatar.animation}>{avatar.emoji}</span>
      
      {/* Include animation styles */}
      <style>{`
        @keyframes bounce-slow {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-5px); }
        }
        @keyframes float {
          0%, 100% { transform: translateY(0) rotate(0deg); }
          25% { transform: translateY(-3px) rotate(2deg); }
          75% { transform: translateY(3px) rotate(-2deg); }
        }
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-2px); }
          75% { transform: translateX(2px); }
        }
        @keyframes sparkle {
          0%, 100% { filter: brightness(1); transform: scale(1); }
          50% { filter: brightness(1.3); transform: scale(1.1); }
        }
        @keyframes pulse-glow {
          0%, 100% { filter: drop-shadow(0 0 2px rgba(255,255,255,0.5)); }
          50% { filter: drop-shadow(0 0 8px rgba(255,255,255,0.8)); }
        }
        @keyframes wiggle {
          0%, 100% { transform: rotate(0deg); }
          25% { transform: rotate(-5deg); }
          75% { transform: rotate(5deg); }
        }
        @keyframes fire {
          0%, 100% { transform: scale(1) translateY(0); filter: brightness(1); }
          50% { transform: scale(1.05) translateY(-2px); filter: brightness(1.2); }
        }
        @keyframes rainbow {
          0% { filter: hue-rotate(0deg); }
          100% { filter: hue-rotate(360deg); }
        }
        @keyframes ghost {
          0%, 100% { opacity: 1; transform: translateY(0); }
          50% { opacity: 0.7; transform: translateY(-4px); }
        }
        @keyframes wobble {
          0%, 100% { transform: rotate(0deg) scale(1); }
          25% { transform: rotate(-3deg) scale(0.98); }
          75% { transform: rotate(3deg) scale(1.02); }
        }
        .animate-bounce-slow { animation: bounce-slow 1.5s ease-in-out infinite; }
        .animate-float { animation: float 2s ease-in-out infinite; }
        .animate-shake { animation: shake 0.5s ease-in-out infinite; }
        .animate-sparkle { animation: sparkle 1.5s ease-in-out infinite; }
        .animate-pulse-glow { animation: pulse-glow 2s ease-in-out infinite; }
        .animate-wiggle { animation: wiggle 0.8s ease-in-out infinite; }
        .animate-fire { animation: fire 0.6s ease-in-out infinite; }
        .animate-rainbow { animation: rainbow 3s linear infinite; }
        .animate-ghost { animation: ghost 2s ease-in-out infinite; }
        .animate-wobble { animation: wobble 1.2s ease-in-out infinite; }
      `}</style>
    </div>
  );
};
