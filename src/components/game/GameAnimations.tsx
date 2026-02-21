import { useEffect, useState } from "react";

interface Particle {
  id: number;
  x: number;
  y: number;
  size: number;
  color: string;
  speed: number;
  angle: number;
  opacity: number;
}

interface GameAnimationsProps {
  theme?: string;
  isCorrect?: boolean | null;
  isActive?: boolean;
}

const themeColors: Record<string, string[]> = {
  cyber: ["hsl(var(--primary))", "hsl(var(--accent))", "hsl(var(--secondary))"],
  math: ["#4F46E5", "#818CF8", "#C7D2FE"],
  science: ["#10B981", "#34D399", "#6EE7B7"],
  history: ["#F59E0B", "#FBBF24", "#FCD34D"],
  geography: ["#3B82F6", "#60A5FA", "#93C5FD"],
  language: ["#EC4899", "#F472B6", "#F9A8D4"],
  art: ["#8B5CF6", "#A78BFA", "#C4B5FD"],
  music: ["#EF4444", "#F87171", "#FCA5A5"],
  sports: ["#22C55E", "#4ADE80", "#86EFAC"],
  default: ["hsl(var(--primary))", "hsl(var(--accent))", "hsl(var(--secondary))"],
};

const getThemeFromTopic = (topic?: string): string => {
  if (!topic) return "cyber";
  const lowerTopic = topic.toLowerCase();
  
  if (lowerTopic.includes("math") || lowerTopic.includes("algebra") || lowerTopic.includes("geometr") || lowerTopic.includes("arifmetik")) return "math";
  if (lowerTopic.includes("fizik") || lowerTopic.includes("kimyo") || lowerTopic.includes("biolog") || lowerTopic.includes("science")) return "science";
  if (lowerTopic.includes("tarix") || lowerTopic.includes("history")) return "history";
  if (lowerTopic.includes("geograf") || lowerTopic.includes("davlat") || lowerTopic.includes("poytaxt")) return "geography";
  if (lowerTopic.includes("til") || lowerTopic.includes("adabiy") || lowerTopic.includes("language") || lowerTopic.includes("english")) return "language";
  if (lowerTopic.includes("san'at") || lowerTopic.includes("rasm") || lowerTopic.includes("art")) return "art";
  if (lowerTopic.includes("musiqa") || lowerTopic.includes("music")) return "music";
  if (lowerTopic.includes("sport") || lowerTopic.includes("futbol") || lowerTopic.includes("olimpia")) return "sports";
  
  return "cyber";
};

export const useThemeColors = (theme?: string) => {
  const detectedTheme = getThemeFromTopic(theme);
  return themeColors[detectedTheme] || themeColors.default;
};

export const GameAnimations = ({ theme, isCorrect, isActive = true }: GameAnimationsProps) => {
  const [particles, setParticles] = useState<Particle[]>([]);
  const colors = useThemeColors(theme);

  useEffect(() => {
    if (!isActive) return;

    // Generate initial particles
    const initialParticles: Particle[] = Array.from({ length: 20 }, (_, i) => ({
      id: i,
      x: Math.random() * 100,
      y: Math.random() * 100,
      size: Math.random() * 6 + 2,
      color: colors[Math.floor(Math.random() * colors.length)],
      speed: Math.random() * 0.5 + 0.2,
      angle: Math.random() * 360,
      opacity: Math.random() * 0.5 + 0.3,
    }));
    setParticles(initialParticles);

    const interval = setInterval(() => {
      setParticles(prev => prev.map(p => ({
        ...p,
        y: p.y - p.speed,
        x: p.x + Math.sin(p.angle) * 0.3,
        opacity: p.y < 10 ? p.opacity * 0.95 : p.opacity,
        ...(p.y < -5 ? { y: 105, x: Math.random() * 100, opacity: Math.random() * 0.5 + 0.3 } : {})
      })));
    }, 50);

    return () => clearInterval(interval);
  }, [colors, isActive]);

  // Celebration effect when answer is correct
  useEffect(() => {
    if (isCorrect === true) {
      const celebrationParticles: Particle[] = Array.from({ length: 30 }, (_, i) => ({
        id: 100 + i,
        x: 50 + (Math.random() - 0.5) * 40,
        y: 50,
        size: Math.random() * 10 + 5,
        color: colors[Math.floor(Math.random() * colors.length)],
        speed: Math.random() * 2 + 1,
        angle: (i / 30) * 360,
        opacity: 1,
      }));
      setParticles(prev => [...prev, ...celebrationParticles]);
    }
  }, [isCorrect, colors]);

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
      {/* Floating particles */}
      {particles.map((particle) => (
        <div
          key={particle.id}
          className="absolute rounded-full transition-all duration-75"
          style={{
            left: `${particle.x}%`,
            top: `${particle.y}%`,
            width: `${particle.size}px`,
            height: `${particle.size}px`,
            backgroundColor: particle.color,
            opacity: particle.opacity,
            transform: `rotate(${particle.angle}deg)`,
            boxShadow: `0 0 ${particle.size * 2}px ${particle.color}`,
          }}
        />
      ))}

      {/* Gradient overlays */}
      <div 
        className="absolute top-0 left-0 w-full h-1/3 opacity-20"
        style={{
          background: `linear-gradient(180deg, ${colors[0]} 0%, transparent 100%)`,
        }}
      />
      <div 
        className="absolute bottom-0 left-0 w-full h-1/3 opacity-10"
        style={{
          background: `linear-gradient(0deg, ${colors[1]} 0%, transparent 100%)`,
        }}
      />

      {/* Animated corner accents */}
      <div 
        className="absolute top-0 left-0 w-32 h-32 animate-pulse"
        style={{
          background: `radial-gradient(circle at top left, ${colors[0]}40 0%, transparent 70%)`,
        }}
      />
      <div 
        className="absolute top-0 right-0 w-32 h-32 animate-pulse"
        style={{
          background: `radial-gradient(circle at top right, ${colors[1]}40 0%, transparent 70%)`,
          animationDelay: "-1s",
        }}
      />
      <div 
        className="absolute bottom-0 left-0 w-32 h-32 animate-pulse"
        style={{
          background: `radial-gradient(circle at bottom left, ${colors[2]}40 0%, transparent 70%)`,
          animationDelay: "-2s",
        }}
      />
      <div 
        className="absolute bottom-0 right-0 w-32 h-32 animate-pulse"
        style={{
          background: `radial-gradient(circle at bottom right, ${colors[0]}40 0%, transparent 70%)`,
          animationDelay: "-0.5s",
        }}
      />
    </div>
  );
};

// Enhanced Confetti effect with multiple shapes
interface ConfettiPiece {
  id: number;
  x: number;
  color: string;
  delay: number;
  size: number;
  shape: 'square' | 'circle' | 'star' | 'triangle';
  rotation: number;
  rotationSpeed: number;
}

export const ConfettiEffect = ({ isActive }: { isActive: boolean }) => {
  const [confetti, setConfetti] = useState<ConfettiPiece[]>([]);

  useEffect(() => {
    if (!isActive) {
      setConfetti([]);
      return;
    }

    const colors = ["#FFD700", "#FF6B6B", "#4ECDC4", "#45B7D1", "#96CEB4", "#FFEAA7", "#FF69B4", "#00FF88", "#9B59B6"];
    const shapes: ConfettiPiece['shape'][] = ['square', 'circle', 'star', 'triangle'];
    
    const newConfetti: ConfettiPiece[] = Array.from({ length: 80 }, (_, i) => ({
      id: i,
      x: Math.random() * 100,
      color: colors[Math.floor(Math.random() * colors.length)],
      delay: Math.random() * 1.5,
      size: Math.random() * 12 + 6,
      shape: shapes[Math.floor(Math.random() * shapes.length)],
      rotation: Math.random() * 360,
      rotationSpeed: (Math.random() - 0.5) * 720,
    }));
    setConfetti(newConfetti);

    const timeout = setTimeout(() => setConfetti([]), 6000);
    return () => clearTimeout(timeout);
  }, [isActive]);

  const renderShape = (piece: ConfettiPiece) => {
    const style = {
      width: `${piece.size}px`,
      height: `${piece.size}px`,
      backgroundColor: piece.shape !== 'star' ? piece.color : 'transparent',
    };

    switch (piece.shape) {
      case 'circle':
        return <div style={{ ...style, borderRadius: '50%' }} />;
      case 'triangle':
        return (
          <div 
            style={{ 
              width: 0, 
              height: 0, 
              borderLeft: `${piece.size / 2}px solid transparent`,
              borderRight: `${piece.size / 2}px solid transparent`,
              borderBottom: `${piece.size}px solid ${piece.color}`,
              backgroundColor: 'transparent',
            }} 
          />
        );
      case 'star':
        return (
          <div style={{ fontSize: `${piece.size}px`, color: piece.color, lineHeight: 1 }}>
            ✦
          </div>
        );
      default:
        return <div style={style} />;
    }
  };

  if (!isActive || confetti.length === 0) return null;

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-50">
      {confetti.map((c) => (
        <div
          key={c.id}
          className="absolute confetti-piece"
          style={{
            left: `${c.x}%`,
            top: "-30px",
            animationDelay: `${c.delay}s`,
            '--rotation-speed': `${c.rotationSpeed}deg`,
          } as React.CSSProperties}
        >
          {renderShape(c)}
        </div>
      ))}
      <style>{`
        @keyframes confetti-fall {
          0% { 
            transform: translateY(0) rotate(0deg) scale(1); 
            opacity: 1; 
          }
          25% {
            transform: translateY(25vh) rotate(var(--rotation-speed, 180deg)) scale(1.1);
          }
          50% {
            transform: translateY(50vh) rotate(calc(var(--rotation-speed, 180deg) * 2)) scale(0.9);
          }
          75% {
            transform: translateY(75vh) rotate(calc(var(--rotation-speed, 180deg) * 3)) scale(1.05);
          }
          100% { 
            transform: translateY(110vh) rotate(calc(var(--rotation-speed, 180deg) * 4)) scale(0.8); 
            opacity: 0; 
          }
        }
        .confetti-piece {
          animation: confetti-fall 4s cubic-bezier(0.25, 0.46, 0.45, 0.94) forwards;
        }
      `}</style>
    </div>
  );
};

// Fireworks effect for big wins
export const FireworksEffect = ({ isActive }: { isActive: boolean }) => {
  const [explosions, setExplosions] = useState<Array<{ id: number; x: number; y: number; color: string }>>([]);

  useEffect(() => {
    if (!isActive) {
      setExplosions([]);
      return;
    }

    const colors = ["#FFD700", "#FF6B6B", "#4ECDC4", "#FF69B4", "#00FF88"];
    const createExplosion = () => {
      const newExplosion = {
        id: Date.now() + Math.random(),
        x: 20 + Math.random() * 60,
        y: 20 + Math.random() * 40,
        color: colors[Math.floor(Math.random() * colors.length)],
      };
      setExplosions(prev => [...prev, newExplosion]);
      
      setTimeout(() => {
        setExplosions(prev => prev.filter(e => e.id !== newExplosion.id));
      }, 1500);
    };

    // Create multiple explosions
    createExplosion();
    const intervals = [
      setTimeout(createExplosion, 200),
      setTimeout(createExplosion, 400),
      setTimeout(createExplosion, 700),
      setTimeout(createExplosion, 1000),
    ];

    return () => intervals.forEach(clearTimeout);
  }, [isActive]);

  if (!isActive && explosions.length === 0) return null;

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-50">
      {explosions.map((explosion) => (
        <div
          key={explosion.id}
          className="absolute firework"
          style={{
            left: `${explosion.x}%`,
            top: `${explosion.y}%`,
            '--firework-color': explosion.color,
          } as React.CSSProperties}
        >
          {Array.from({ length: 12 }).map((_, i) => (
            <div
              key={i}
              className="firework-particle"
              style={{
                '--angle': `${i * 30}deg`,
                backgroundColor: explosion.color,
              } as React.CSSProperties}
            />
          ))}
        </div>
      ))}
      <style>{`
        .firework {
          position: absolute;
          width: 4px;
          height: 4px;
        }
        .firework-particle {
          position: absolute;
          width: 6px;
          height: 6px;
          border-radius: 50%;
          animation: firework-explode 1.5s ease-out forwards;
          box-shadow: 0 0 6px var(--firework-color), 0 0 12px var(--firework-color);
        }
        @keyframes firework-explode {
          0% {
            transform: rotate(var(--angle)) translateY(0) scale(1);
            opacity: 1;
          }
          100% {
            transform: rotate(var(--angle)) translateY(100px) scale(0);
            opacity: 0;
          }
        }
      `}</style>
    </div>
  );
};

// Sparkle effect around elements
export const SparkleEffect = ({ isActive, children }: { isActive: boolean; children: React.ReactNode }) => {
  return (
    <div className="relative inline-block">
      {children}
      {isActive && (
        <>
          <div className="absolute -top-2 -left-2 w-3 h-3 sparkle sparkle-1">✦</div>
          <div className="absolute -top-1 -right-3 w-3 h-3 sparkle sparkle-2">✦</div>
          <div className="absolute -bottom-2 -left-3 w-3 h-3 sparkle sparkle-3">✦</div>
          <div className="absolute -bottom-1 -right-2 w-3 h-3 sparkle sparkle-4">✦</div>
          <style>{`
            .sparkle {
              color: gold;
              font-size: 12px;
              animation: sparkle-animation 1s ease-in-out infinite;
            }
            .sparkle-1 { animation-delay: 0s; }
            .sparkle-2 { animation-delay: 0.25s; }
            .sparkle-3 { animation-delay: 0.5s; }
            .sparkle-4 { animation-delay: 0.75s; }
            @keyframes sparkle-animation {
              0%, 100% { opacity: 0; transform: scale(0.5); }
              50% { opacity: 1; transform: scale(1.2); }
            }
          `}</style>
        </>
      )}
    </div>
  );
};

// Timer animation component
export const TimerAnimation = ({ timeLeft, totalTime }: { timeLeft: number; totalTime: number }) => {
  const percentage = (timeLeft / totalTime) * 100;
  const isUrgent = timeLeft <= 5;
  const isWarning = timeLeft <= 10 && timeLeft > 5;

  return (
    <div className="relative w-full h-3 bg-muted overflow-hidden">
      <div 
        className={`h-full transition-all duration-1000 ease-linear ${
          isUrgent ? 'bg-destructive' : isWarning ? 'bg-secondary' : 'bg-accent'
        }`}
        style={{ width: `${percentage}%` }}
      />
      {isUrgent && (
        <>
          <div 
            className="absolute inset-0 bg-destructive/30 animate-pulse"
            style={{ animationDuration: "0.3s" }}
          />
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="h-full w-1 bg-background/50 animate-ping" style={{ animationDuration: "0.5s" }} />
          </div>
        </>
      )}
    </div>
  );
};

export default GameAnimations;
