import { useState, useEffect } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { CyberButton } from '@/components/ui/cyber-button';
import { Maximize2, X, QrCode, Smartphone } from 'lucide-react';
import { BrainLogo } from '@/components/BrainLogo';

interface QRCodeFullscreenProps {
  pinCode: string;
}

export const QRCodeFullscreen = ({ pinCode }: QRCodeFullscreenProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const baseUrl = window.location.origin;
  const joinUrl = `${baseUrl}/play?pin=${pinCode}`;

  // Handle fullscreen API
  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch (err) {
      console.error('Fullscreen error:', err);
    }
  };

  // Listen for fullscreen changes
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  // Exit fullscreen when dialog closes
  useEffect(() => {
    if (!isOpen && isFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
  }, [isOpen, isFullscreen]);

  return (
    <>
      <CyberButton
        variant="outline"
        size="sm"
        onClick={() => setIsOpen(true)}
        className="gap-2"
      >
        <Maximize2 className="w-4 h-4" />
        Kattalashtirish
      </CyberButton>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="max-w-full w-full h-full max-h-full p-0 border-0 bg-background">
          <div className="relative w-full h-full flex flex-col items-center justify-center p-8">
            {/* Close button */}
            <button
              onClick={() => setIsOpen(false)}
              className="absolute top-4 right-4 p-2 rounded-lg bg-muted hover:bg-muted/80 transition-colors z-50"
            >
              <X className="w-6 h-6" />
            </button>

            {/* Fullscreen toggle */}
            <button
              onClick={toggleFullscreen}
              className="absolute top-4 left-4 p-2 rounded-lg bg-muted hover:bg-muted/80 transition-colors z-50"
            >
              <Maximize2 className="w-6 h-6" />
            </button>

            {/* Content */}
            <div className="flex flex-col items-center gap-8 animate-fade-in">
              {/* Logo and Title */}
              <div className="flex items-center gap-4">
                <BrainLogo size="lg" />
                <h1 className="font-display text-4xl md:text-6xl font-bold text-primary text-glow-primary">
                  CYBERBRAIN
                </h1>
              </div>

              {/* PIN Code - Large */}
              <div className="text-center">
                <p className="font-mono text-lg text-muted-foreground mb-2">
                  O'yinga qo'shilish uchun PIN kod:
                </p>
                <div className="font-display text-6xl md:text-8xl font-bold tracking-[0.3em] text-accent text-glow-accent">
                  {pinCode}
                </div>
              </div>

              {/* QR Code - Large */}
              <div className="p-6 bg-card border-4 border-border rounded-2xl shadow-2xl">
                <QRCodeSVG 
                  value={joinUrl}
                  size={300}
                  level="M"
                  includeMargin={false}
                  bgColor="transparent"
                  fgColor="hsl(var(--foreground))"
                />
              </div>

              {/* Instructions */}
              <div className="text-center space-y-3">
                <div className="flex items-center justify-center gap-3 text-muted-foreground">
                  <Smartphone className="w-6 h-6" />
                  <span className="font-mono text-lg">
                    Telefoningiz bilan QR kodni scan qiling
                  </span>
                </div>
                <p className="font-mono text-muted-foreground">
                  yoki <span className="text-primary font-bold text-xl">{baseUrl.replace('https://', '')}/play</span> sahifasiga kiring
                </p>
              </div>
            </div>

            {/* Animated background elements */}
            <div className="absolute inset-0 pointer-events-none overflow-hidden -z-10">
              <div className="absolute top-20 left-20 w-96 h-96 bg-primary/5 rounded-full blur-3xl animate-float" />
              <div className="absolute bottom-20 right-20 w-96 h-96 bg-accent/5 rounded-full blur-3xl animate-float" style={{ animationDelay: '-3s' }} />
              <div className="absolute top-1/2 left-1/4 w-64 h-64 bg-secondary/5 rounded-full blur-3xl animate-float" style={{ animationDelay: '-5s' }} />
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};
