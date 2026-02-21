import { useEffect, useState } from "react";
import { Trophy, Medal, Star, Sparkles } from "lucide-react";

interface ResultsAnimationsProps {
  rank: number;
  score: number;
  isVisible: boolean;
}

// Animated counter hook
export const useAnimatedCounter = (end: number, duration: number = 2000, isVisible: boolean = true) => {
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!isVisible) return;
    
    let startTime: number;
    let animationFrame: number;
    
    const animate = (timestamp: number) => {
      if (!startTime) startTime = timestamp;
      const progress = Math.min((timestamp - startTime) / duration, 1);
      
      // Easing function for smooth animation
      const easeOutQuart = 1 - Math.pow(1 - progress, 4);
      setCount(Math.floor(easeOutQuart * end));
      
      if (progress < 1) {
        animationFrame = requestAnimationFrame(animate);
      }
    };
    
    animationFrame = requestAnimationFrame(animate);
    
    return () => cancelAnimationFrame(animationFrame);
  }, [end, duration, isVisible]);

  return count;
};

// Celebration stars effect
export const CelebrationStars = ({ isActive, rank }: { isActive: boolean; rank: number }) => {
  const [stars, setStars] = useState<Array<{ id: number; x: number; y: number; size: number; delay: number }>>([]);

  useEffect(() => {
    if (!isActive || rank > 3) return;

    const newStars = Array.from({ length: rank === 1 ? 30 : rank === 2 ? 20 : 15 }, (_, i) => ({
      id: i,
      x: Math.random() * 100,
      y: Math.random() * 100,
      size: Math.random() * 20 + 10,
      delay: Math.random() * 2,
    }));
    setStars(newStars);

    const timeout = setTimeout(() => setStars([]), 5000);
    return () => clearTimeout(timeout);
  }, [isActive, rank]);

  if (!isActive || stars.length === 0) return null;

  const color = rank === 1 ? "#FFD700" : rank === 2 ? "#C0C0C0" : "#CD7F32";

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-40">
      {stars.map((star) => (
        <div
          key={star.id}
          className="absolute animate-twinkle"
          style={{
            left: `${star.x}%`,
            top: `${star.y}%`,
            animationDelay: `${star.delay}s`,
          }}
        >
          <Star
            className="fill-current"
            style={{
              width: star.size,
              height: star.size,
              color: color,
              filter: `drop-shadow(0 0 ${star.size / 2}px ${color})`,
            }}
          />
        </div>
      ))}
      <style>{`
        @keyframes twinkle {
          0%, 100% { opacity: 0; transform: scale(0) rotate(0deg); }
          50% { opacity: 1; transform: scale(1) rotate(180deg); }
        }
        .animate-twinkle {
          animation: twinkle 2s ease-in-out infinite;
        }
      `}</style>
    </div>
  );
};

// Rank badge with animation
export const AnimatedRankBadge = ({ rank }: { rank: number }) => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const timeout = setTimeout(() => setIsVisible(true), 500);
    return () => clearTimeout(timeout);
  }, []);

  const getBadgeStyles = () => {
    switch (rank) {
      case 1:
        return {
          bg: "bg-gradient-to-br from-yellow-400 via-yellow-500 to-yellow-600",
          shadow: "shadow-[0_0_40px_rgba(234,179,8,0.5)]",
          icon: <Trophy className="w-12 h-12 text-yellow-900" />,
          text: "G'olib!",
        };
      case 2:
        return {
          bg: "bg-gradient-to-br from-gray-300 via-gray-400 to-gray-500",
          shadow: "shadow-[0_0_30px_rgba(156,163,175,0.5)]",
          icon: <Medal className="w-10 h-10 text-gray-700" />,
          text: "2-o'rin!",
        };
      case 3:
        return {
          bg: "bg-gradient-to-br from-amber-500 via-amber-600 to-amber-700",
          shadow: "shadow-[0_0_30px_rgba(245,158,11,0.5)]",
          icon: <Medal className="w-10 h-10 text-amber-900" />,
          text: "3-o'rin!",
        };
      default:
        return {
          bg: "bg-gradient-to-br from-primary/80 via-primary to-primary/80",
          shadow: "shadow-[0_0_20px_rgba(var(--primary),0.3)]",
          icon: <Sparkles className="w-8 h-8 text-primary-foreground" />,
          text: `#${rank}`,
        };
    }
  };

  const styles = getBadgeStyles();

  return (
    <div
      className={`
        relative flex flex-col items-center justify-center 
        w-32 h-32 rounded-full
        ${styles.bg} ${styles.shadow}
        transition-all duration-700 ease-out
        ${isVisible ? 'scale-100 opacity-100' : 'scale-0 opacity-0'}
      `}
    >
      {styles.icon}
      <span className="font-display font-bold text-lg mt-1 text-inherit">
        {styles.text}
      </span>
      
      {rank <= 3 && (
        <div className="absolute inset-0 rounded-full animate-ping opacity-20" 
          style={{ backgroundColor: rank === 1 ? '#FFD700' : rank === 2 ? '#C0C0C0' : '#CD7F32' }} 
        />
      )}
    </div>
  );
};

// Score reveal animation
export const AnimatedScore = ({ score, label }: { score: number; label: string }) => {
  const [isVisible, setIsVisible] = useState(false);
  const animatedScore = useAnimatedCounter(score, 1500, isVisible);

  useEffect(() => {
    const timeout = setTimeout(() => setIsVisible(true), 800);
    return () => clearTimeout(timeout);
  }, []);

  return (
    <div className={`text-center transition-all duration-500 ${isVisible ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'}`}>
      <p className="font-display text-5xl font-bold text-accent animate-pulse">
        {animatedScore}
      </p>
      <p className="text-muted-foreground font-mono text-sm mt-1">{label}</p>
    </div>
  );
};

// Stats card with reveal animation
const StatsCardNumeric = ({ value, label, icon, delay = 0, colorClass = "text-primary" }: { value: number; label: string; icon: React.ReactNode; delay?: number; colorClass?: string }) => {
  const [isVisible, setIsVisible] = useState(false);
  const animatedValue = useAnimatedCounter(value, 1000, isVisible);

  useEffect(() => {
    const timeout = setTimeout(() => setIsVisible(true), 1000 + delay);
    return () => clearTimeout(timeout);
  }, [delay]);

  return (
    <div className={`bg-muted/50 border-2 border-border p-4 text-center transition-all duration-500 ease-out ${isVisible ? 'translate-y-0 opacity-100 scale-100' : 'translate-y-8 opacity-0 scale-95'}`}>
      <div className={`flex justify-center mb-2 ${colorClass}`}>{icon}</div>
      <p className={`font-display text-2xl font-bold ${colorClass}`}>{animatedValue}</p>
      <p className="text-muted-foreground font-mono text-xs mt-1">{label}</p>
    </div>
  );
};

export const StatsCard = ({ value, label, icon, delay = 0, colorClass = "text-primary" }: { value: number | string; label: string; icon: React.ReactNode; delay?: number; colorClass?: string }) => {
  if (typeof value === 'number') {
    return <StatsCardNumeric value={value} label={label} icon={icon} delay={delay} colorClass={colorClass} />;
  }
  return <StatsCardString value={value} label={label} icon={icon} delay={delay} colorClass={colorClass} />;
};

const StatsCardString = ({ value, label, icon, delay = 0, colorClass = "text-primary" }: { value: string; label: string; icon: React.ReactNode; delay?: number; colorClass?: string }) => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const timeout = setTimeout(() => setIsVisible(true), 1000 + delay);
    return () => clearTimeout(timeout);
  }, [delay]);

  return (
    <div className={`bg-muted/50 border-2 border-border p-4 text-center transition-all duration-500 ease-out ${isVisible ? 'translate-y-0 opacity-100 scale-100' : 'translate-y-8 opacity-0 scale-95'}`}>
      <div className={`flex justify-center mb-2 ${colorClass}`}>{icon}</div>
      <p className={`font-display text-2xl font-bold ${colorClass}`}>{value}</p>
      <p className="text-muted-foreground font-mono text-xs mt-1">{label}</p>
    </div>
  );
};

// Answer result row with animation
export const AnimatedAnswerRow = ({ 
  index, 
  isCorrect, 
  children 
}: { 
  index: number; 
  isCorrect: boolean;
  children: React.ReactNode;
}) => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const timeout = setTimeout(() => setIsVisible(true), 1500 + index * 100);
    return () => clearTimeout(timeout);
  }, [index]);

  return (
    <div 
      className={`
        border-2 p-4 transition-all duration-300
        ${isCorrect ? 'border-accent/50 bg-accent/5' : 'border-destructive/50 bg-destructive/5'}
        ${isVisible ? 'translate-x-0 opacity-100' : 'translate-x-8 opacity-0'}
      `}
    >
      {children}
    </div>
  );
};
