import { QRCodeSVG } from 'qrcode.react';
import { CyberCard, CyberCardContent } from '@/components/ui/cyber-card';
import { Smartphone, QrCode } from 'lucide-react';

interface GameQRCodeProps {
  pinCode: string;
  size?: number;
  showCard?: boolean;
}

export const GameQRCode = ({ pinCode, size = 180, showCard = true }: GameQRCodeProps) => {
  // Generate the join URL with PIN pre-filled
  const baseUrl = window.location.origin;
  const joinUrl = `${baseUrl}/play?pin=${pinCode}`;

  const qrContent = (
    <div className="flex flex-col items-center gap-3">
      <div className="flex items-center gap-2 text-muted-foreground font-mono text-sm">
        <QrCode className="w-4 h-4" />
        <span>QR kodni scan qiling</span>
      </div>
      
      <div className="p-3 bg-background border-2 border-border rounded-lg">
        <QRCodeSVG 
          value={joinUrl}
          size={size}
          level="M"
          includeMargin={false}
          bgColor="transparent"
          fgColor="hsl(var(--foreground))"
        />
      </div>
      
      <div className="flex items-center gap-2 text-accent font-mono text-xs">
        <Smartphone className="w-4 h-4" />
        <span>Telefoningiz bilan scan qiling</span>
      </div>
      
      <p className="text-muted-foreground font-mono text-xs text-center max-w-[200px]">
        yoki <span className="text-primary font-bold">{baseUrl.replace('https://', '')}/play</span> sahifasiga kiring
      </p>
    </div>
  );

  if (!showCard) {
    return qrContent;
  }

  return (
    <CyberCard glow="secondary">
      <CyberCardContent className="py-4">
        {qrContent}
      </CyberCardContent>
    </CyberCard>
  );
};
