import { Link } from "react-router-dom";
import { BrainLogo } from "@/components/BrainLogo";
import { CyberButton } from "@/components/ui/cyber-button";
import { Users, GraduationCap, Zap, Trophy, Clock, Target, Shield, Bot, BookOpen } from "lucide-react";

const Index = () => {
  return (
    <div className="min-h-screen bg-background cyber-grid overflow-hidden">
      {/* Animated background elements */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-20 left-10 w-64 h-64 bg-primary/5 rounded-full blur-3xl animate-float" />
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-secondary/5 rounded-full blur-3xl animate-float" style={{ animationDelay: "-3s" }} />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-accent/3 rounded-full blur-3xl" />
      </div>

      {/* Header */}
      <header className="relative z-10 border-b-2 border-border bg-background/80 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3">
            <BrainLogo size="sm" />
            <span className="font-display text-xl font-bold text-primary text-glow-primary">
              CYBERBRAIN
            </span>
          </Link>
          <nav className="flex items-center gap-4">
            <Link to="/teacher/login">
              <CyberButton variant="outline" size="sm">
                <GraduationCap className="w-4 h-4" />
                O'qituvchi
              </CyberButton>
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <main className="relative z-10">
        <section className="container mx-auto px-4 py-20 text-center">
          <div className="flex justify-center mb-8">
            <BrainLogo size="xl" />
          </div>
          
          <h1 className="font-display text-5xl md:text-7xl font-black uppercase mb-6 text-foreground">
            <span className="text-primary text-glow-primary">CYBER</span>
            <span className="text-secondary text-glow-secondary">BRAIN</span>
          </h1>
          
          <p className="text-xl md:text-2xl text-muted-foreground max-w-2xl mx-auto mb-12 font-mono">
            Real-vaqtda interaktiv viktorina platformasi. O'yin orqali o'rganing!
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-6 mb-20">
            <Link to="/play">
              <CyberButton size="xl" variant="default">
                <Zap className="w-6 h-6" />
                O'yinga Kirish
              </CyberButton>
            </Link>
            <Link to="/teacher/login">
              <CyberButton size="xl" variant="secondary">
                <GraduationCap className="w-6 h-6" />
                O'qituvchi Paneli
              </CyberButton>
            </Link>
          </div>

          {/* Features */}
          <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            <FeatureCard
              icon={<Clock className="w-10 h-10" />}
              title="Real-Vaqt"
              description="Barcha ishtirokchilar bir vaqtda javob beradi"
              glow="primary"
            />
            <FeatureCard
              icon={<Trophy className="w-10 h-10" />}
              title="Reyting"
              description="Tezlik va to'g'rilik asosida ball to'plang"
              glow="secondary"
            />
            <FeatureCard
              icon={<Target className="w-10 h-10" />}
              title="PIN Kod"
              description="6 xonali kod bilan o'yinga qo'shiling"
              glow="accent"
            />
          </div>
        </section>

        {/* How it works */}
        <section className="container mx-auto px-4 py-20 border-t-2 border-border">
          <h2 className="font-display text-3xl md:text-4xl font-bold text-center mb-16 uppercase">
            <span className="text-primary">Qanday</span>{" "}
            <span className="text-foreground">Ishlaydi?</span>
          </h2>

          <div className="grid md:grid-cols-2 gap-12 max-w-4xl mx-auto">
            <div className="space-y-6">
              <h3 className="font-display text-xl text-secondary uppercase flex items-center gap-3">
                <GraduationCap className="w-6 h-6" />
                O'qituvchi Uchun
              </h3>
              <ul className="space-y-4 text-muted-foreground font-mono">
                <li className="flex items-start gap-3">
                  <span className="text-primary font-bold">01.</span>
                  Tizimga kiring va test blokini yarating
                </li>
                <li className="flex items-start gap-3">
                  <span className="text-primary font-bold">02.</span>
                  Savollar, vaqt va ball qo'shing
                </li>
                <li className="flex items-start gap-3">
                  <span className="text-primary font-bold">03.</span>
                  "Boshlash" tugmasini bosing - PIN yaratiladi
                </li>
                <li className="flex items-start gap-3">
                  <span className="text-primary font-bold">04.</span>
                  Natijalarni real vaqtda kuzating
                </li>
              </ul>
            </div>

            <div className="space-y-6">
              <h3 className="font-display text-xl text-accent uppercase flex items-center gap-3">
                <Users className="w-6 h-6" />
                O'quvchi Uchun
              </h3>
              <ul className="space-y-4 text-muted-foreground font-mono">
                <li className="flex items-start gap-3">
                  <span className="text-accent font-bold">01.</span>
                  "O'yinga Kirish" tugmasini bosing
                </li>
                <li className="flex items-start gap-3">
                  <span className="text-accent font-bold">02.</span>
                  6 xonali PIN kodni kiriting
                </li>
                <li className="flex items-start gap-3">
                  <span className="text-accent font-bold">03.</span>
                  Nickname tanlang va "Join" bosing
                </li>
                <li className="flex items-start gap-3">
                  <span className="text-accent font-bold">04.</span>
                  Savollarga tez javob bering!
                </li>
              </ul>
            </div>
          </div>
        </section>
      </main>

      {/* About Project Section */}
      <section className="relative z-10 border-t-2 border-border bg-card/50 backdrop-blur-sm py-16">
        <div className="container mx-auto px-4 max-w-4xl">
          <h2 className="font-display text-3xl md:text-4xl font-bold text-center mb-12 uppercase">
            <span className="text-primary">Loyiha</span>{" "}
            <span className="text-foreground">Haqida</span>
          </h2>

          <div className="bg-card border-2 border-border p-8 md:p-10 mb-8">
            <div className="flex items-center gap-3 mb-6">
              <Shield className="w-8 h-8 text-primary" />
              <h3 className="font-display text-xl text-primary uppercase">Maxsus Platforma</h3>
            </div>
            <p className="text-muted-foreground font-mono text-sm md:text-base leading-relaxed mb-4">
              <span className="text-foreground font-bold">CyberBrain</span> — bu <span className="text-secondary font-semibold">Tolqinboyev Husan</span> tomonidan <span className="text-accent font-semibold">Cyber University</span> universiteti uchun maxsus ishlab chiqilgan interaktiv ta'lim platformasi. Loyiha hozirda yopiq tizim sifatida ishlamoqda va faqat universitet ichida foydalanish uchun mo'ljallangan.
            </p>
            <p className="text-muted-foreground font-mono text-sm md:text-base leading-relaxed">
              Platforma o'qituvchilarga darslarni an'anaviy uslubdan farqli ravishda — <span className="text-primary font-semibold">interaktiv va qiziqarli formatda</span> o'tkazish imkoniyatini beradi. O'quvchilar real vaqtda viktorinalarda ishtirok etib, bilimlarini sinab ko'rishlari mumkin.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <div className="bg-card border-2 border-border p-6">
              <div className="flex items-center gap-3 mb-4">
                <Bot className="w-7 h-7 text-secondary" />
                <h4 className="font-display text-lg text-secondary uppercase">AI Yordamchi</h4>
              </div>
              <p className="text-muted-foreground font-mono text-sm leading-relaxed">
                Tizim sun'iy intellekt (AI) yordamchi funksiyasiga ega bo'lib, o'qituvchilarga test savollarini avtomatik yaratishda yordam beradi. Mavzu, qiyinchilik darajasi va tilni tanlash orqali bir necha soniyada sifatli savollar tayyorlanadi.
              </p>
            </div>

            <div className="bg-card border-2 border-border p-6">
              <div className="flex items-center gap-3 mb-4">
                <BookOpen className="w-7 h-7 text-accent" />
                <h4 className="font-display text-lg text-accent uppercase">Loyiha Maqsadi</h4>
              </div>
              <p className="text-muted-foreground font-mono text-sm leading-relaxed">
                Loyihaning asosiy maqsadi — ta'lim jarayonini zamonaviy texnologiyalar yordamida boyitish, darslarni interaktiv o'tkazish va talabalarning bilim darajasini real vaqtda baholash imkoniyatini yaratishdir.
              </p>
            </div>
          </div>

          <div className="mt-8 bg-card border-2 border-primary/30 p-6 text-center">
            <p className="text-muted-foreground font-mono text-xs md:text-sm">
              <span className="text-primary">⚡</span> Barcha huquqlar himoyalangan • Cyber University • Ishlab chiquvchi: <span className="text-secondary font-semibold">Tolqinboyev Husan</span> <span className="text-primary">⚡</span>
            </p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t-2 border-border bg-background/80 backdrop-blur-sm py-8">
        <div className="container mx-auto px-4 text-center">
          <p className="text-muted-foreground font-mono text-sm">
            © 2024 CyberBrain — Cyber University uchun maxsus interaktiv ta'lim platformasi
          </p>
          <p className="text-muted-foreground font-mono text-xs mt-2">
            Ishlab chiquvchi: Tolqinboyev Husan
          </p>
        </div>
      </footer>
    </div>
  );
};

interface FeatureCardProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  glow: "primary" | "secondary" | "accent";
}

function FeatureCard({ icon, title, description, glow }: FeatureCardProps) {
  const glowClasses = {
    primary: "border-primary/30 hover:border-primary hover:glow-primary text-primary",
    secondary: "border-secondary/30 hover:border-secondary hover:glow-secondary text-secondary",
    accent: "border-accent/30 hover:border-accent hover:glow-accent text-accent",
  };

  return (
    <div className={`bg-card border-2 p-8 transition-all duration-300 ${glowClasses[glow]}`}>
      <div className="flex justify-center mb-4">{icon}</div>
      <h3 className="font-display text-lg font-bold uppercase mb-2">{title}</h3>
      <p className="text-muted-foreground font-mono text-sm">{description}</p>
    </div>
  );
}

export default Index;
