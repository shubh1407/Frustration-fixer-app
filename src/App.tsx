import React, { useState, useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

type ScreenState = 
  | 'HOME' 
  | 'ANALYZING' 
  | 'MOOD_REVEAL' 
  | 'HAPPY_FLOW' 
  | 'RELEASE_MENU' 
  | 'RELEASE_INTERACTIVE' 
  | 'RELEASE_CHECK' 
  | 'REANALYZING'
  | 'CALM_MODE' 
  | 'FINAL'
  | 'CRISIS';

type MoodAnalysis = {
  mood: string;
  emotion_score: number;
  intensity: string;
  category: string;
  trigger: string;
  short_summary: string;
  recommended_release: string;
  confidence: number;
  is_crisis: boolean;
};

type CalmData = {
  quote: string;
  quote_reasoning: string;
  solutions: { title: string; description: string }[];
};

// --- MOOD WORLD THEME SYSTEM ---
const THEMES: Record<string, { bg1: string, bg2: string, bg3: string, orb: string, textPrimary: string, textSecondary: string }> = {
  HOME: { bg1: '#FDFBF7', bg2: '#F4E8F4', bg3: '#E3F2FD', orb: '#FFDAB9', textPrimary: '#2D3748', textSecondary: '#718096' },
  HAPPY: { bg1: '#FFF3E0', bg2: '#FFF9C4', bg3: '#FCE4EC', orb: '#FFD700', textPrimary: '#B7791F', textSecondary: '#D69E2E' },
  EXCITED: { bg1: '#FFF3E0', bg2: '#FFF9C4', bg3: '#FCE4EC', orb: '#FFD700', textPrimary: '#B7791F', textSecondary: '#D69E2E' },
  ANGRY: { bg1: '#FFEBEE', bg2: '#FBE9E7', bg3: '#FFE0B2', orb: '#FF5722', textPrimary: '#C53030', textSecondary: '#E53E3E' },
  FRUSTRATED: { bg1: '#FFEBEE', bg2: '#FBE9E7', bg3: '#FFE0B2', orb: '#FF5722', textPrimary: '#C53030', textSecondary: '#E53E3E' },
  SAD: { bg1: '#E8EAF6', bg2: '#E3F2FD', bg3: '#F3E5F5', orb: '#7986CB', textPrimary: '#2C5282', textSecondary: '#4299E1' },
  HURT: { bg1: '#E8EAF6', bg2: '#E3F2FD', bg3: '#F3E5F5', orb: '#7986CB', textPrimary: '#2C5282', textSecondary: '#4299E1' },
  ANXIOUS: { bg1: '#E0F2F1', bg2: '#E0F7FA', bg3: '#F1F8E9', orb: '#4DB6AC', textPrimary: '#285E61', textSecondary: '#319795' },
  STRESSED: { bg1: '#E0F2F1', bg2: '#E0F7FA', bg3: '#F1F8E9', orb: '#4DB6AC', textPrimary: '#285E61', textSecondary: '#319795' },
  NUMB: { bg1: '#F5F5F5', bg2: '#ECEFF1', bg3: '#E8EAF6', orb: '#B0BEC5', textPrimary: '#4A5568', textSecondary: '#A0AEC0' },
  EMPTY: { bg1: '#F5F5F5', bg2: '#ECEFF1', bg3: '#E8EAF6', orb: '#B0BEC5', textPrimary: '#4A5568', textSecondary: '#A0AEC0' },
  MIXED: { bg1: '#F3E5F5', bg2: '#FFF3E0', bg3: '#E0F7FA', orb: '#CE93D8', textPrimary: '#6B46C1', textSecondary: '#9F7AEA' },
  CALM: { bg1: '#FDFBF7', bg2: '#F4E8F4', bg3: '#E8F5E9', orb: '#A5D6A7', textPrimary: '#276749', textSecondary: '#48BB78' },
};

function getTheme(screen: ScreenState, mood: string) {
  if (screen === 'HOME' || screen === 'FINAL' || screen === 'ANALYZING' || screen === 'CRISIS') return THEMES.HOME;
  if (screen === 'CALM_MODE' || screen === 'REANALYZING') return THEMES.CALM;
  return THEMES[mood?.toUpperCase()] || THEMES.HOME;
}

// --- MAIN APP ---
export default function App() {
  const [screen, setScreen] = useState<ScreenState>('HOME');
  const [text, setText] = useState('');
  const [moodData, setMoodData] = useState<MoodAnalysis | null>(null);
  const [selectedRelease, setSelectedRelease] = useState('');
  const [initialScore, setInitialScore] = useState(0);
  const [currentScore, setCurrentScore] = useState(0);
  const [calmData, setCalmData] = useState<CalmData | null>(null);

  const resetSession = () => {
    setScreen('HOME');
    setText('');
    setMoodData(null);
    setSelectedRelease('');
    setInitialScore(0);
    setCurrentScore(0);
    setCalmData(null);
  };

  const handleAnalyze = async (inputText: string) => {
    setText(inputText);
    setScreen('ANALYZING');
    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: inputText })
      });
      if (!res.ok) throw new Error('Failed to analyze mood');
      const data = await res.json();
      setMoodData(data);
      setInitialScore(data.emotion_score || 0);
      setCurrentScore(data.emotion_score || 0);
      
      setTimeout(() => {
        if (data.is_crisis) setScreen('CRISIS');
        else setScreen('MOOD_REVEAL');
      }, 1500);
    } catch (err) {
      setMoodData({
        mood: "frustrated", emotion_score: 80, intensity: "high", category: "unknown", trigger: "Unknown",
        short_summary: "Oops, something interrupted the flow.", recommended_release: "shoot",
        confidence: 1, is_crisis: false
      });
      setInitialScore(80);
      setCurrentScore(80);
      setScreen('MOOD_REVEAL');
    }
  };

  const handleMoodNext = () => {
    if (!moodData) return;
    const m = moodData.mood.toLowerCase();
    
    if (['happy', 'excited'].includes(m) || ['sad', 'hurt', 'anxious'].includes(m) || ['angry', 'frustrated', 'stressed'].includes(m)) {
      setScreen('RELEASE_MENU');
    } else {
      setScreen('CALM_MODE');
    }
  };

  const handleReanalyze = async (followUp: string) => {
    setScreen('REANALYZING');
    try {
      const res = await fetch('/api/reanalyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ original_text: text, previous_score: currentScore, follow_up_text: followUp })
      });
      if (!res.ok) throw new Error('Failed to reanalyze');
      const data = await res.json();
      setCurrentScore(data.new_score || Math.max(0, currentScore - 20));
      setTimeout(() => setScreen('CALM_MODE'), 1500);
    } catch (err) {
      setCurrentScore(Math.max(0, currentScore - 20));
      setScreen('CALM_MODE');
    }
  };

  const handleLoadCalm = async () => {
    if (!moodData) return;
    try {
      const res = await fetch('/api/calm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, mood: moodData.mood, trigger: moodData.trigger, category: moodData.category })
      });
      if (!res.ok) throw new Error('Failed to load calm data');
      const data = await res.json();
      setCalmData(data);
    } catch (err) {
      console.error(err);
      setCalmData({
        quote: "Breathe. You are stronger than this moment.",
        quote_reasoning: "Because sometimes you just need to breathe.",
        solutions: [
          { title: "DO THIS NOW", description: "Take a step back and drink water." },
          { title: "HANDLE THE ACTUAL PROBLEM", description: "Break it down into small tasks." },
          { title: "PREVENT A REPEAT", description: "Set clearer boundaries next time." }
        ]
      });
    }
  };

  const theme = getTheme(screen, moodData?.mood || '');

  return (
    <div 
      className="min-h-screen relative overflow-hidden transition-all duration-[2000ms] ease-in-out font-sans text-[#1a1a24]"
      style={{
        background: `radial-gradient(circle at 50% -20%, ${theme.bg1} 0%, ${theme.bg2} 50%, ${theme.bg3} 100%)`
      }}
    >
      {/* 3D MOOD WORLD BACKGROUND */}
      <MoodWorldBackground theme={theme} screen={screen} />

      {/* CONTENT LAYER */}
      <div className="relative z-30 max-w-5xl mx-auto px-6 py-12 flex flex-col min-h-screen justify-center perspective-[1000px]">
        {screen === 'HOME' && <HomeScreen onAnalyze={handleAnalyze} theme={theme} />}
        {screen === 'ANALYZING' && <AnalyzingScreen theme={theme} />}
        {screen === 'REANALYZING' && <AnalyzingScreen label="Feeling the shift..." theme={theme} />}
        {screen === 'CRISIS' && <CrisisScreen onReset={resetSession} />}
        {screen === 'MOOD_REVEAL' && moodData && <MoodReveal data={moodData} onNext={handleMoodNext} theme={theme} />}
        
        {screen === 'HAPPY_FLOW' && moodData && <HappyFlow onReset={resetSession} theme={theme} />}
        
        {screen === 'RELEASE_MENU' && moodData && (
          <ReleaseMenu 
            mood={moodData.mood}
            recommended={moodData.recommended_release}
            onSelect={(mode: string) => {
              setSelectedRelease(mode);
              setScreen('RELEASE_INTERACTIVE');
            }} 
            theme={theme}
          />
        )}
        
        {screen === 'RELEASE_INTERACTIVE' && (
          <ReleaseInteractive 
            mode={selectedRelease} 
            text={text}
            onComplete={() => setScreen('RELEASE_CHECK')} 
            theme={theme}
          />
        )}
        
        {screen === 'RELEASE_CHECK' && (
          <ReleaseCheck 
            onNext={(status) => {
              if (status === 'NO') setScreen('RELEASE_MENU');
              else setScreen('CALM_MODE');
            }}
            onReanalyze={handleReanalyze}
            theme={theme}
          />
        )}
        
        {screen === 'CALM_MODE' && (
          <CalmMode 
            moodData={moodData!} 
            calmData={calmData}
            onLoad={handleLoadCalm}
            onNext={() => setScreen('FINAL')} 
            theme={theme}
          />
        )}
        
        {screen === 'FINAL' && (
          <FinalScreen 
            moodData={moodData!}
            initialScore={initialScore}
            finalScore={currentScore}
            calmData={calmData!}
            onReset={resetSession}
            theme={theme}
          />
        )}
      </div>
    </div>
  );
}

// --- MOOD WORLD BACKGROUND COMPONENT ---
function MoodWorldBackground({ theme, screen }: { theme: any, screen: string }) {
  const isRelease = screen === 'RELEASE_INTERACTIVE';
  
  return (
    <div className="fixed inset-0 pointer-events-none z-0 perspective-[1000px] overflow-hidden">
      <div 
        className={cn(
          "absolute top-1/2 left-1/2 w-[60vw] h-[60vw] md:w-[40vw] md:h-[40vw] rounded-full mix-blend-multiply blur-[80px] transition-all duration-[3000ms] ease-in-out",
          screen === 'CALM_MODE' || screen === 'HOME' ? "animate-breathe" : "animate-float scale-110",
          isRelease && "scale-[1.5] blur-[120px] opacity-40"
        )}
        style={{ 
          background: `radial-gradient(circle, ${theme.orb} 0%, transparent 70%)`,
          opacity: isRelease ? 0.4 : 0.6
        }} 
      />
      
      <div 
        className="absolute bottom-[-10%] right-[-10%] w-[50vw] h-[50vw] rounded-full blur-[100px] opacity-40 mix-blend-multiply transition-all duration-[2000ms]"
        style={{ background: theme.bg2 }}
      />

      <div className="absolute inset-0">
        {Array.from({ length: 15 }).map((_, i) => (
          <div 
            key={i}
            className="absolute rounded-full mix-blend-overlay"
            style={{
              width: Math.random() * 20 + 10 + 'px',
              height: Math.random() * 20 + 10 + 'px',
              background: theme.orb,
              left: Math.random() * 100 + 'vw',
              top: Math.random() * 100 + 'vh',
              animation: `float-particle ${Math.random() * 10 + 10}s ease-in-out infinite alternate`,
              animationDelay: `-${Math.random() * 10}s`,
              filter: `blur(${Math.random() * 5 + 2}px)`,
              opacity: 0.3
            }}
          />
        ))}
      </div>
      
      <div className="absolute inset-0 opacity-[0.03] bg-[linear-gradient(rgba(0,0,0,0.1)_1px,transparent_1px),linear-gradient(90deg,rgba(0,0,0,0.1)_1px,transparent_1px)] bg-[size:40px_40px] [transform:rotateX(60deg)_translateZ(-200px)_translateY(-100px)]" />
    </div>
  );
}

// --- SCREENS ---

function HomeScreen({ onAnalyze, theme }: any) {
  const [val, setVal] = useState('');
  
  return (
    <div className="w-full flex flex-col items-center animate-fade-in relative z-10">
      <h1 className="text-5xl md:text-7xl font-serif italic font-semibold tracking-tight mb-4 text-center text-[#2D3748]">
        Kya hua? Sab theek hai?
      </h1>
      <p className="text-xl text-[#718096] mb-12 text-center font-light tracking-wide">Tell me what's going on. No judgment.</p>
      
      <div className="w-full max-w-2xl relative group">
        <div className="absolute -inset-1 bg-gradient-to-r from-white/40 to-white/10 rounded-[32px] blur opacity-50 group-hover:opacity-100 transition duration-500"></div>
        <textarea
          className="relative w-full glass-panel rounded-[32px] p-8 text-xl text-[#2D3748] placeholder-[#A0AEC0] focus:outline-none focus:ring-2 focus:ring-white/50 transition-all min-h-[220px] resize-y shadow-2xl"
          placeholder="I'm feeling really frustrated because..."
          value={val}
          onChange={(e) => setVal(e.target.value)}
        />
      </div>
      
      <button 
        className="mt-12 px-14 py-5 rounded-full bg-white/60 hover:bg-white text-[#2D3748] font-semibold text-lg tracking-[0.2em] transition-all shadow-[0_8px_32px_rgba(0,0,0,0.05)] hover:shadow-[0_12px_40px_rgba(0,0,0,0.1)] hover:-translate-y-1 disabled:opacity-50 disabled:hover:translate-y-0 backdrop-blur-md border border-white"
        disabled={val.trim().length < 3}
        onClick={() => onAnalyze(val)}
      >
        LET'S CHECK
      </button>
    </div>
  );
}

function AnalyzingScreen({ label = "Understanding...", theme }: any) {
  return (
    <div className="flex flex-col items-center justify-center animate-fade-in h-[60vh]">
      <div className="w-32 h-32 relative flex items-center justify-center mb-8">
        <div className="absolute inset-0 rounded-full border border-white/40 animate-[spin_3s_linear_infinite]" />
        <div className="absolute inset-4 rounded-full border border-white/60 border-t-transparent animate-[spin_2s_ease-in-out_infinite_reverse]" />
        <div className="w-12 h-12 rounded-full" style={{ background: theme.orb, filter: 'blur(8px)', animation: 'breathe-orb 2s infinite' }} />
      </div>
      <div className="text-2xl font-serif italic text-[#718096] animate-pulse tracking-widest">{label}</div>
    </div>
  );
}

function CrisisScreen({ onReset }: { onReset: () => void }) {
  return (
    <div className="text-center animate-fade-in max-w-lg mx-auto glass-panel p-12 rounded-[40px]">
      <div className="text-6xl mb-8">💙</div>
      <h2 className="text-3xl font-serif font-bold mb-6 text-[#2D3748]">You are not alone.</h2>
      <p className="text-lg text-[#718096] mb-8 leading-relaxed font-light">
        It sounds like you're going through a really dark moment. 
        Please know that there are people who want to support you right now. 
        This app isn't equipped to help with severe crises, but there is real help available.
      </p>
      <div className="bg-white/40 border border-white/60 rounded-2xl p-6 mb-10 text-left shadow-sm">
        <p className="font-semibold text-[#C53030] mb-2 tracking-wide">Emergency Resources:</p>
        <p className="text-[#4A5568] text-sm leading-relaxed">Please reach out to a local crisis hotline, emergency services, or a trusted person in your life.</p>
      </div>
      <button onClick={onReset} className="text-[#A0AEC0] hover:text-[#2D3748] transition-colors tracking-widest uppercase text-sm font-semibold">Return home</button>
    </div>
  );
}

function MoodReveal({ data, onNext, theme }: any) {
  return (
    <div className="flex flex-col items-center animate-fade-in-up">
      <div className="text-xs tracking-[6px] text-black/40 font-bold mb-16 uppercase">Current State</div>
      
      <div className="relative mb-16 flex justify-center items-center">
        <div 
          className="w-48 h-48 rounded-full mix-blend-multiply blur-xl animate-float absolute"
          style={{ background: theme.orb }}
        />
        <div className="w-32 h-32 rounded-full bg-white/30 backdrop-blur-md border border-white/50 shadow-2xl z-10 flex items-center justify-center text-4xl font-serif italic text-black/60">
          {data.emotion_score}
        </div>
      </div>
      
      <h2 className="text-6xl font-serif font-bold uppercase tracking-widest mb-8" style={{ color: theme.textPrimary }}>
        {data.mood}
      </h2>
      
      <p className="text-2xl text-black/60 font-light italic mb-16 text-center max-w-xl leading-relaxed">
        "{data.short_summary}"
      </p>
      
      <button 
        onClick={onNext}
        className="px-12 py-4 rounded-full bg-white/50 hover:bg-white text-black/80 font-semibold tracking-[0.2em] border border-white transition-all backdrop-blur-md shadow-lg hover:shadow-xl hover:-translate-y-1"
      >
        CONTINUE
      </button>
    </div>
  );
}

function HappyFlow({ onReset, theme }: any) {
  useEffect(() => {
    const end = Date.now() + 3000;
    const frame = () => {
      confetti({ particleCount: 4, angle: 60, spread: 55, origin: { x: 0 }, colors: ['#FFD700', '#FFB6C1', '#FFFACD'] });
      confetti({ particleCount: 4, angle: 120, spread: 55, origin: { x: 1 }, colors: ['#FFD700', '#FFB6C1', '#FFFACD'] });
      if (Date.now() < end) requestAnimationFrame(frame);
    };
    frame();
  }, []);

  return (
    <div className="text-center animate-fade-in-up max-w-2xl mx-auto">
      <h2 className="text-5xl font-serif font-bold mb-6" style={{ color: theme.textPrimary }}>Yaar yeh toh amazing hai!</h2>
      <p className="text-xl text-black/60 mb-16 font-light">Let's celebrate this energy.</p>
      
      <div className="flex flex-col gap-6">
        {[
          { icon: '✨', title: 'MAKE IT BIGGER', desc: 'Turn the achievement into a celebration moment.' },
          { icon: '📸', title: 'SAVE THE WIN', desc: 'Keep a mental screenshot of this feeling.' },
          { icon: '🚀', title: 'KEEP THE ENERGY', desc: 'One small action to continue the momentum.' }
        ].map((opt, i) => (
          <button key={i} onClick={onReset} className="glass-panel p-6 rounded-3xl text-left group hover:-translate-y-1 transition-all flex items-center gap-6">
            <div className="text-3xl opacity-60 group-hover:opacity-100 group-hover:scale-110 transition-all">{opt.icon}</div>
            <div>
              <div className="text-lg font-bold text-black/80 tracking-wide mb-1">{opt.title}</div>
              <div className="text-sm text-black/50">{opt.desc}</div>
            </div>
          </button>
        ))}
      </div>
      
      <button onClick={onReset} className="mt-16 text-xs text-black/40 hover:text-black/80 uppercase tracking-widest font-bold transition-colors">Restart</button>
    </div>
  );
}

function ReleaseMenu({ mood, recommended, onSelect, theme }: any) {
  const m = mood.toLowerCase();
  const isSad = ['sad', 'hurt', 'anxious'].includes(m);
  const isHappy = ['happy', 'excited'].includes(m);

  let options = [];
  if (isHappy) {
    options = [
      { id: 'fireworks', title: 'FIREWORKS', desc: 'Launch a celebration' },
      { id: 'highfive', title: 'HIGH FIVE', desc: 'Slap a high five' }
    ];
  } else if (isSad) {
    options = [
      { id: 'lanterns', title: 'LANTERNS', desc: 'Release light into the sky' },
      { id: 'bloom', title: 'BLOOM', desc: 'Grow a field of flowers' },
      { id: 'stars', title: 'STARS', desc: 'Light up the dark void' }
    ];
  } else {
    options = [
      { id: 'shoot', title: 'SHOOT IT', desc: 'Blast it away with a gun' },
      { id: 'hammer', title: 'SMASH IT', desc: 'Crush the screen with a hammer' },
      { id: 'bat', title: 'BEAT IT', desc: 'Swing a baseball bat' },
      { id: 'bomb', title: 'BLOW IT UP', desc: 'Place explosives and detonate' },
      { id: 'punch', title: 'PUNCH IT', desc: 'Bare-knuckle boxing' }
    ];
  }

  return (
    <div className="animate-fade-in-up w-full max-w-5xl mx-auto py-12">
      <h1 className="text-4xl md:text-5xl font-serif font-bold mb-4 text-center" style={{ color: theme.textPrimary }}>
        {isHappy ? "Let's celebrate this energy!" : isSad ? "Let's bring some light..." : "Before we fix anything..."}
      </h1>
      <p className="text-xl text-black/50 text-center mb-16 font-light">
        {isHappy ? "Choose how you want to celebrate." : isSad ? "Choose a way to lift your mood gently." : "Choose your weapon. Let it out."}
      </p>
      
      <div className="flex flex-wrap justify-center gap-8 relative perspective-[1200px]">
        {options.map(opt => (
          <button 
            key={opt.id}
            onClick={() => onSelect(opt.id)}
            className={cn(
              "glass-portal w-64 h-64 rounded-full flex flex-col items-center justify-center p-8 text-center relative group",
              recommended === opt.id && "ring-2 ring-white/80 shadow-[0_0_50px_rgba(255,255,255,0.4)]"
            )}
          >
            {recommended === opt.id && (
              <div className="absolute -top-4 bg-white text-black text-[10px] font-bold px-4 py-1.5 rounded-full tracking-widest shadow-md">
                RECOMMENDED
              </div>
            )}
            <div className="text-2xl font-serif font-bold mb-2 text-black/80 tracking-widest uppercase">{opt.title}</div>
            <div className="text-sm text-black/50 font-light leading-relaxed">{opt.desc}</div>
            
            <div className={cn(
              "absolute inset-0 rounded-full blur-2xl -z-10 opacity-0 group-hover:opacity-40 transition-opacity duration-700",
              opt.id==='shoot' ? 'bg-red-500' : 
              opt.id==='hammer' ? 'bg-orange-500' : 
              opt.id==='bat' ? 'bg-yellow-500' : 
              opt.id==='blackhole' ? 'bg-purple-800' :
              opt.id==='lanterns' ? 'bg-yellow-400' :
              opt.id==='bloom' ? 'bg-pink-400' :
              opt.id==='stars' ? 'bg-blue-400' :
              opt.id==='fireworks' ? 'bg-pink-500' :
              opt.id==='highfive' ? 'bg-orange-400' :
              'bg-purple-500'
            )} />
          </button>
        ))}
      </div>
    </div>
  );
}

function ReleaseInteractive({ mode, text, onComplete, theme }: any) {
  return (
    <div className="relative w-full h-full min-h-[70vh]">
      <div className="fixed top-8 right-8 z-[100]">
        <button 
          onClick={onComplete}
          className="glass-panel px-6 py-4 rounded-full font-bold text-sm tracking-[3px] text-black/80 hover:text-black hover:bg-white/90 transition-all uppercase flex items-center gap-3 shadow-2xl hover:scale-105"
        >
          <span className="text-lg leading-none">✕</span> Check In
        </button>
      </div>

      <div className="w-full h-full pt-16">
        {mode === 'shoot' && <AnimShoot text={text} theme={theme} />}
        {mode === 'hammer' && <AnimHammer text={text} theme={theme} />}
        {mode === 'bat' && <AnimBat text={text} theme={theme} />}
        {mode === 'bomb' && <AnimBomb text={text} theme={theme} />}
        {mode === 'punch' && <AnimPunch text={text} theme={theme} />}
        {mode === 'fireworks' && <AnimFireworks text={text} theme={theme} />}
        {mode === 'highfive' && <AnimHighFive text={text} theme={theme} />}
        {mode === 'lanterns' && <AnimLanterns text={text} theme={theme} />}
        {mode === 'bloom' && <AnimBloom text={text} theme={theme} />}
        {mode === 'stars' && <AnimStars text={text} theme={theme} />}
        {!['shoot', 'hammer', 'bat', 'bomb', 'punch', 'fireworks', 'highfive', 'lanterns', 'bloom', 'stars'].includes(mode) && <AnimShoot text={text} theme={theme} />}
      </div>
    </div>
  );
}

// --- NEW VISCERAL ANIMATION COMPONENTS ---

function AnimShoot({ text, theme }: any) {
  const [holes, setHoles] = useState<{x:number, y:number}[]>([]);
  const cursorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const move = (e: MouseEvent) => {
      if (cursorRef.current) {
        cursorRef.current.style.left = `${e.clientX - 40}px`;
        cursorRef.current.style.top = `${e.clientY - 40}px`;
      }
    };
    window.addEventListener('mousemove', move);
    return () => window.removeEventListener('mousemove', move);
  }, []);

  const fire = (e: React.MouseEvent) => {
    setHoles(prev => [...prev, { x: e.clientX, y: e.clientY }]);
    if (cursorRef.current) {
      cursorRef.current.classList.remove('animate-[recoil_0.2s_ease-out]');
      void cursorRef.current.offsetWidth; 
      cursorRef.current.classList.add('animate-[recoil_0.2s_ease-out]');
    }
    
    // Muzzle flash
    const flash = document.createElement('div');
    flash.className = 'fixed rounded-full bg-yellow-400 blur-lg animate-[muzzle-flash_0.15s_ease-out_forwards] pointer-events-none z-[100]';
    flash.style.left = `${e.clientX - 50}px`;
    flash.style.top = `${e.clientY - 50}px`;
    flash.style.width = '100px';
    flash.style.height = '100px';
    document.body.appendChild(flash);
    setTimeout(() => flash.remove(), 200);
  };

  return (
    <div className="fixed inset-0 z-40 cursor-none flex flex-col items-center justify-center overflow-hidden" onClick={fire}>
      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none z-0">
        <h3 className="text-black/40 tracking-[6px] text-xs font-bold mb-10 uppercase">Aim and Fire</h3>
        <div className="glass-panel p-10 rounded-[40px] max-w-xl text-3xl font-serif italic text-black/60 text-center">
          "{text}"
        </div>
      </div>

      {holes.map((h, i) => (
        <div key={i} className="absolute pointer-events-none animate-pop-in" style={{ left: h.x - 20, top: h.y - 20, zIndex: 10 }}>
          <svg width="40" height="40" viewBox="0 0 50 50">
            <circle cx="25" cy="25" r="4" fill="#111" />
            <circle cx="25" cy="25" r="10" fill="none" stroke="#555" strokeWidth="1" strokeDasharray="2 2" />
            <path d="M25 25 L 10 10 M25 25 L 40 15 M25 25 L 45 35 M25 25 L 20 45 M25 25 L 5 30" stroke="#000" strokeWidth="1.5" opacity="0.6" />
            <path d="M25 25 L 15 5 M25 25 L 45 5 M25 25 L 35 45 M25 25 L 10 40" stroke="#000" strokeWidth="0.5" opacity="0.3" />
            <circle cx="25" cy="25" r="6" fill="rgba(0,0,0,0.4)" filter="blur(2px)"/>
          </svg>
        </div>
      ))}

      {/* Custom Crosshair Cursor */}
      <div ref={cursorRef} className="fixed pointer-events-none z-50">
        <svg width="80" height="80" viewBox="0 0 100 100" style={{ filter: 'drop-shadow(0px 5px 5px rgba(0,0,0,0.3))' }}>
          <circle cx="50" cy="50" r="30" fill="none" stroke="red" strokeWidth="2" opacity="0.8"/>
          <circle cx="50" cy="50" r="2" fill="red" />
          <path d="M50 10 L50 40 M50 90 L50 60 M10 50 L40 50 M90 50 L60 50" stroke="red" strokeWidth="2" opacity="0.8" />
        </svg>
      </div>
    </div>
  );
}

function AnimHammer({ text, theme }: any) {
  const [cracks, setCracks] = useState<{x:number, y:number, r:number}[]>([]);
  const [shake, setShake] = useState(false);
  const cursorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const move = (e: MouseEvent) => {
      if (cursorRef.current) {
        cursorRef.current.style.left = `${e.clientX - 25}px`;
        cursorRef.current.style.top = `${e.clientY - 40}px`;
      }
    };
    window.addEventListener('mousemove', move);
    return () => window.removeEventListener('mousemove', move);
  }, []);

  const smash = (e: React.MouseEvent) => {
    setShake(true);
    setTimeout(() => setShake(false), 400);
    setCracks(prev => [...prev, { x: e.clientX, y: e.clientY, r: Math.random() * 360 }]);
    
    if (cursorRef.current) {
      cursorRef.current.classList.remove('animate-[hammer-strike_0.25s_ease-in-out]');
      void cursorRef.current.offsetWidth; 
      cursorRef.current.classList.add('animate-[hammer-strike_0.25s_ease-in-out]');
    }
  };

  return (
    <div 
      className={cn("fixed inset-0 z-40 cursor-none flex flex-col items-center justify-center overflow-hidden", shake && "animate-shake")}
      onClick={smash}
    >
      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none z-0">
        <h3 className="text-black/40 tracking-[6px] text-xs font-bold mb-10 uppercase">Swing to shatter</h3>
        <div className="glass-panel p-10 rounded-[40px] max-w-xl text-3xl font-serif italic text-black/60 text-center">
          "{text}"
        </div>
      </div>

      {cracks.map((c, i) => (
        <div key={i} className="absolute pointer-events-none" style={{ left: c.x - 100, top: c.y - 100, zIndex: 10 }}>
           <svg width="200" height="200" viewBox="0 0 200 200" style={{ transform: `rotate(${c.r}deg)` }}>
              <g stroke="#ffffff" fill="none" opacity="0.9" strokeLinecap="round" strokeLinejoin="round" filter="drop-shadow(0 2px 4px rgba(0,0,0,0.2))">
                <path d="M100 100 L50 20 L30 10" strokeWidth="3"/>
                <path d="M100 100 L160 40 L190 30" strokeWidth="2.5"/>
                <path d="M100 100 L140 160 L150 190" strokeWidth="3"/>
                <path d="M100 100 L40 140 L20 180" strokeWidth="2.5"/>
                <path d="M100 100 L10 90" strokeWidth="1.5"/>
                <path d="M100 100 L180 110" strokeWidth="1.5"/>
                <path d="M75 60 L125 70 L130 130 L70 120 Z" strokeWidth="1" opacity="0.5"/>
                <path d="M60 40 L145 50 L150 140 L50 140 Z" strokeWidth="0.5" opacity="0.3"/>
              </g>
            </svg>
        </div>
      ))}

      {/* Custom Hammer Cursor */}
      <div ref={cursorRef} className="fixed pointer-events-none z-50 transform-gpu origin-bottom-right">
        <svg width="120" height="150" viewBox="0 0 100 150" style={{ filter: 'drop-shadow(5px 10px 10px rgba(0,0,0,0.4))' }}>
          <path d="M45 40 L55 40 L52 140 C52 145 48 145 48 140 Z" fill="#603813" />
          <path d="M48 100 L52 100 L52 140 C52 145 48 145 48 140 Z" fill="#2c3e50" />
          <path d="M40 30 C 20 30 10 45 5 50 C 10 50 15 45 20 40 L 40 40 L 40 20 Z" fill="#7f8c8d" />
          <rect x="40" y="20" width="20" height="30" rx="2" fill="#95a5a6" />
          <rect x="60" y="25" width="30" height="20" rx="3" fill="#bdc3c7" />
        </svg>
      </div>
    </div>
  );
}

function AnimBat({ text, theme }: any) {
  const [hits, setHits] = useState(0);
  const [cracks, setCracks] = useState<{x:number, y:number, r:number}[]>([]);
  const words = text.split(' ').filter(Boolean).slice(0, 20);
  const cursorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const move = (e: MouseEvent) => {
      if (cursorRef.current) {
        cursorRef.current.style.left = `${e.clientX - 20}px`;
        cursorRef.current.style.top = `${e.clientY - 200}px`;
      }
    };
    window.addEventListener('mousemove', move);
    return () => window.removeEventListener('mousemove', move);
  }, []);

  const swing = (e: React.MouseEvent) => {
    setHits(h => h + 1);
    setCracks(prev => [...prev, { x: e.clientX, y: e.clientY, r: Math.random() * 360 }]);
    if (cursorRef.current) {
      cursorRef.current.classList.remove('animate-[bat-swing-real_0.3s_cubic-bezier(.17,.89,.32,1.28)]');
      void cursorRef.current.offsetWidth;
      cursorRef.current.classList.add('animate-[bat-swing-real_0.3s_cubic-bezier(.17,.89,.32,1.28)]');
    }
  };

  return (
    <div className="fixed inset-0 z-40 cursor-none flex flex-col items-center justify-center overflow-hidden" onClick={swing}>
      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none z-0">
        <h3 className="text-black/40 tracking-[6px] text-xs font-bold mb-10 uppercase">Click to swing</h3>
        <div className="flex flex-wrap justify-center gap-6 max-w-3xl p-10">
          {words.map((w: string, i: number) => {
            const isHit = hits > i;
            return (
              <span 
                key={i}
                className={cn(
                  "text-4xl md:text-5xl font-serif px-2 transition-all duration-[1200ms] ease-out inline-block",
                  isHit ? "opacity-0 blur-md pointer-events-none" : "text-black/80"
                )}
                style={isHit ? {
                  transform: `translate3d(${(Math.random()-0.5)*1500}px, ${(Math.random()-1)*1000}px, 0) scale(${Math.random()*2+1}) rotate(${Math.random()*1080}deg)`
                } : {}}
              >
                {w}
              </span>
            );
          })}
        </div>
      </div>

      {cracks.map((c, i) => (
        <div key={i} className="absolute pointer-events-none" style={{ left: c.x - 100, top: c.y - 100, zIndex: 10 }}>
           <svg width="200" height="200" viewBox="0 0 200 200" style={{ transform: `rotate(${c.r}deg)` }}>
              <g stroke="#ffffff" fill="none" opacity="0.9" strokeLinecap="round" strokeLinejoin="round" filter="drop-shadow(0 2px 4px rgba(0,0,0,0.2))">
                <path d="M100 100 L50 20 L30 10" strokeWidth="3"/>
                <path d="M100 100 L160 40 L190 30" strokeWidth="2.5"/>
                <path d="M100 100 L140 160 L150 190" strokeWidth="3"/>
                <path d="M100 100 L40 140 L20 180" strokeWidth="2.5"/>
                <path d="M100 100 L10 90" strokeWidth="1.5"/>
                <path d="M100 100 L180 110" strokeWidth="1.5"/>
                <path d="M75 60 L125 70 L130 130 L70 120 Z" strokeWidth="1" opacity="0.5"/>
                <path d="M60 40 L145 50 L150 140 L50 140 Z" strokeWidth="0.5" opacity="0.3"/>
              </g>
            </svg>
        </div>
      ))}

      {/* Custom Bat Cursor */}
      <div ref={cursorRef} className="fixed pointer-events-none z-50 origin-bottom">
        <svg width="100" height="250" viewBox="0 0 60 200" style={{ filter: 'drop-shadow(8px 12px 10px rgba(0,0,0,0.5))' }}>
          <path d="M30 10 C35 10 40 15 42 30 L45 150 C45 155 42 160 30 160 C18 160 15 155 15 150 L18 30 C20 15 25 10 30 10 Z" fill="url(#wood)" />
          <path d="M15 150 L45 150 L42 190 C42 195 35 198 30 198 C25 198 18 195 18 190 Z" fill="#1a1a24" />
          <rect x="15" y="193" width="30" height="5" rx="2" fill="#000" />
          <defs>
            <linearGradient id="wood" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#cda579"/>
              <stop offset="30%" stopColor="#e5c8a6"/>
              <stop offset="70%" stopColor="#cda579"/>
              <stop offset="100%" stopColor="#8c6239"/>
            </linearGradient>
          </defs>
        </svg>
      </div>
    </div>
  );
}

function AnimBomb({ text, theme }: any) {
  const [bombs, setBombs] = useState<{id:number, x:number, y:number, phase:'TICK'|'BOOM'|'DONE'}[]>([]);
  const idCounter = useRef(0);

  const placeBomb = (e: React.MouseEvent) => {
    const id = idCounter.current++;
    setBombs(prev => [...prev, { id, x: e.clientX, y: e.clientY, phase: 'TICK' }]);
    
    setTimeout(() => {
      setBombs(prev => prev.map(b => b.id === id ? { ...b, phase: 'BOOM' } : b));
      setTimeout(() => {
        // Leave cracks behind, change phase to DONE
        setBombs(prev => prev.map(b => b.id === id ? { ...b, phase: 'DONE' } : b));
      }, 1500); 
    }, 2000);
  };

  return (
    <div className="fixed inset-0 z-40 flex flex-col items-center justify-center cursor-crosshair overflow-hidden" onClick={placeBomb}>
      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none z-0">
        <h3 className="text-black/40 tracking-[6px] text-xs font-bold mb-10 uppercase">Click to place explosives</h3>
        <div className="glass-panel p-10 rounded-[40px] max-w-xl text-3xl font-serif italic text-black/60 text-center">
          "{text}"
        </div>
      </div>

      {bombs.map((b) => (
        <React.Fragment key={b.id}>
          {b.phase === 'TICK' && (
            <div className="absolute text-5xl animate-pulse pointer-events-none" style={{ left: b.x - 25, top: b.y - 25, filter: 'drop-shadow(0 10px 10px rgba(0,0,0,0.5))' }}>
              <svg width="50" height="50" viewBox="0 0 100 100">
                <rect x="30" y="40" width="15" height="50" rx="5" fill="#c0392b" />
                <rect x="50" y="40" width="15" height="50" rx="5" fill="#c0392b" />
                <rect x="25" y="60" width="45" height="10" fill="#2c3e50" />
                <path d="M45 40 Q 50 10 70 20" fill="none" stroke="#f39c12" strokeWidth="3" />
                <circle cx="70" cy="20" r="5" fill="#e74c3c" className="animate-ping" />
              </svg>
            </div>
          )}
          {b.phase === 'BOOM' && (
            <div className="absolute z-[100] pointer-events-none" style={{ left: b.x, top: b.y }}>
              <div className="absolute -left-[500px] -top-[500px] w-[1000px] h-[1000px] rounded-full bg-gradient-to-r from-yellow-100 via-orange-500 to-transparent mix-blend-overlay animate-huge-blast opacity-0" />
            </div>
          )}
          {(b.phase === 'BOOM' || b.phase === 'DONE') && (
            <div className="absolute pointer-events-none" style={{ left: b.x - 250, top: b.y - 250, zIndex: 5 }}>
              <svg width="500" height="500" viewBox="0 0 500 500" style={{ transform: `rotate(${b.id * 45}deg)` }}>
                <g stroke="#ffffff" fill="none" opacity="0.7" strokeLinecap="round" strokeLinejoin="round" filter="drop-shadow(0 2px 4px rgba(0,0,0,0.2))">
                  <path d="M250 250 L50 50 M250 250 L450 40 M250 250 L350 450 M250 250 L40 350" strokeWidth="4"/>
                  <path d="M250 250 L100 150 M250 250 L380 200 M250 250 L150 400 M250 250 L200 50" strokeWidth="2"/>
                  <path d="M150 150 L250 100 L350 150 M350 350 L250 400 L150 350" strokeWidth="1.5" opacity="0.6"/>
                  <path d="M100 250 L250 150 M400 250 L250 350" strokeWidth="1" opacity="0.4"/>
                  <circle cx="250" cy="250" r="100" fill="rgba(255,255,255,0.05)" />
                  <circle cx="250" cy="250" r="200" fill="rgba(255,255,255,0.02)" />
                </g>
              </svg>
            </div>
          )}
        </React.Fragment>
      ))}
    </div>
  );
}

function AnimPunch({ text, theme }: any) {
  const [dents, setDents] = useState<{x:number, y:number}[]>([]);
  const [shake, setShake] = useState(false);
  const cursorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const move = (e: MouseEvent) => {
      if (cursorRef.current) {
        cursorRef.current.style.left = `${e.clientX - 75}px`;
        cursorRef.current.style.top = `${e.clientY - 75}px`;
      }
    };
    window.addEventListener('mousemove', move);
    return () => window.removeEventListener('mousemove', move);
  }, []);

  const punch = (e: React.MouseEvent) => {
    setShake(true);
    setTimeout(() => setShake(false), 300);
    setDents(prev => [...prev, { x: e.clientX, y: e.clientY }]);
    
    if (cursorRef.current) {
      cursorRef.current.classList.remove('animate-punch-real');
      void cursorRef.current.offsetWidth; 
      cursorRef.current.classList.add('animate-punch-real');
    }
  };

  return (
    <div className={cn("fixed inset-0 z-40 cursor-none flex flex-col items-center justify-center overflow-hidden", shake && "animate-shake")} onClick={punch}>
      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none z-0">
        <h3 className="text-black/40 tracking-[6px] text-xs font-bold mb-10 uppercase">Punch it out</h3>
        <div className="glass-panel p-10 rounded-[40px] max-w-xl text-3xl font-serif italic text-black/60 text-center">
          "{text}"
        </div>
      </div>

      {dents.map((d, i) => (
        <div key={i} className="absolute pointer-events-none animate-pop-in" style={{ left: d.x - 100, top: d.y - 100, zIndex: 10 }}>
           <svg width="200" height="200" viewBox="0 0 200 200">
             <circle cx="100" cy="100" r="50" fill="rgba(0,0,0,0.4)" filter="blur(10px)"/>
             <path d="M100 100 L70 50 M100 100 L140 60 M100 100 L130 150 M100 100 L50 120" stroke="rgba(0,0,0,0.5)" strokeWidth="4" strokeLinecap="round" filter="blur(1px)"/>
             <circle cx="100" cy="100" r="80" fill="none" stroke="rgba(255,255,255,0.4)" strokeWidth="2" className="animate-ping" />
           </svg>
        </div>
      ))}

      {/* Realistic Glove Cursor */}
      <div ref={cursorRef} className="fixed pointer-events-none z-50 origin-bottom">
        <svg width="150" height="150" viewBox="0 0 100 100" style={{ filter: 'drop-shadow(0 20px 20px rgba(0,0,0,0.5))' }}>
          <path d="M20 50 C20 10, 80 10, 80 50 C80 90, 60 90, 50 90 C40 90, 20 90, 20 50 Z" fill="#b91c1c" />
          <path d="M80 50 C95 50, 95 70, 80 80 C70 85, 60 80, 60 70 C60 55, 70 50, 80 50 Z" fill="#991b1b" />
          <rect x="30" y="85" width="40" height="15" rx="5" fill="#111" />
        </svg>
      </div>
    </div>
  );
}

function AnimFireworks({ text }: any) {
  const triggerFirework = (e: React.MouseEvent) => {
    confetti({ particleCount: 60, spread: 80, origin: { x: e.clientX / window.innerWidth, y: e.clientY / window.innerHeight }, colors: ['#ff0a54', '#ff477e', '#ff7096', '#ff85a1', '#fbb1bd', '#f9bec7'] });
  };

  return (
    <div className="fixed inset-0 z-40 cursor-crosshair flex flex-col items-center justify-center overflow-hidden" onClick={triggerFirework}>
      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none z-0">
        <h3 className="text-black/40 tracking-[6px] text-xs font-bold mb-10 uppercase">Click to celebrate</h3>
        <div className="glass-panel p-10 rounded-[40px] max-w-xl text-3xl font-serif italic text-black/60 text-center">
          "{text}"
        </div>
      </div>
    </div>
  );
}

function AnimHighFive({ text }: any) {
  const [fives, setFives] = useState<{x:number, y:number}[]>([]);
  const cursorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const move = (e: MouseEvent) => {
      if (cursorRef.current) {
        cursorRef.current.style.left = `${e.clientX - 50}px`;
        cursorRef.current.style.top = `${e.clientY - 50}px`;
      }
    };
    window.addEventListener('mousemove', move);
    return () => window.removeEventListener('mousemove', move);
  }, []);

  const slap = (e: React.MouseEvent) => {
    setFives(prev => [...prev, { x: e.clientX, y: e.clientY }]);
    confetti({ particleCount: 30, spread: 60, origin: { x: e.clientX / window.innerWidth, y: e.clientY / window.innerHeight }, colors: ['#FFD700', '#FFA500'] });
    if (cursorRef.current) {
      cursorRef.current.classList.remove('animate-punch-real');
      void cursorRef.current.offsetWidth;
      cursorRef.current.classList.add('animate-punch-real');
    }
  };

  return (
    <div className="fixed inset-0 z-40 cursor-none flex flex-col items-center justify-center overflow-hidden" onClick={slap}>
      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none z-0">
        <h3 className="text-black/40 tracking-[6px] text-xs font-bold mb-10 uppercase">Give it a high five</h3>
        <div className="glass-panel p-10 rounded-[40px] max-w-xl text-3xl font-serif italic text-black/60 text-center">
          "{text}"
        </div>
      </div>

      {fives.map((f, i) => (
        <div key={i} className="absolute pointer-events-none animate-pop-in" style={{ left: f.x - 75, top: f.y - 75, zIndex: 10 }}>
          <div className="w-[150px] h-[150px] rounded-full border-4 border-yellow-400 opacity-0 animate-huge-blast" />
        </div>
      ))}

      <div ref={cursorRef} className="fixed pointer-events-none z-50 origin-bottom">
        <span className="text-8xl drop-shadow-2xl">🖐️</span>
      </div>
    </div>
  );
}

function AnimLanterns({ text }: any) {
  const [lanterns, setLanterns] = useState<{id:number, x:number, y:number}[]>([]);
  const idCounter = useRef(0);

  const placeLantern = (e: React.MouseEvent) => {
    const id = idCounter.current++;
    setLanterns(prev => [...prev, { id, x: e.clientX, y: e.clientY }]);
  };

  return (
    <div className="fixed inset-0 z-40 flex flex-col items-center justify-center cursor-crosshair overflow-hidden bg-black/40 transition-colors duration-1000" onClick={placeLantern}>
      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none z-0">
        <h3 className="text-white/60 tracking-[6px] text-xs font-bold mb-10 uppercase">Click to release light</h3>
        <div className="glass-panel border-white/10 p-10 rounded-[40px] max-w-xl text-3xl font-serif italic text-white/80 text-center shadow-2xl">
          "{text}"
        </div>
      </div>

      {lanterns.map((l) => (
        <div key={l.id} className="absolute pointer-events-none animate-lantern" style={{ left: l.x - 30, top: l.y - 40 }}>
           <svg width="60" height="80" viewBox="0 0 60 80" style={{ filter: 'drop-shadow(0 0 20px rgba(255,150,50,0.8))' }}>
              <path d="M10 10 L50 10 L55 70 L5 70 Z" fill="rgba(255,200,100,0.8)" stroke="#ffb347" strokeWidth="2"/>
              <path d="M5 70 L25 80 L55 70" fill="rgba(200,100,50,0.8)"/>
              <circle cx="30" cy="50" r="10" fill="#fff" filter="blur(4px)"/>
              <circle cx="30" cy="50" r="4" fill="#ffd700"/>
           </svg>
        </div>
      ))}
    </div>
  );
}

function AnimBloom({ text }: any) {
  const [flowers, setFlowers] = useState<{id:number, x:number, y:number}[]>([]);
  const idCounter = useRef(0);

  const plant = (e: React.MouseEvent) => {
    const id = idCounter.current++;
    setFlowers(prev => [...prev, { id, x: e.clientX, y: e.clientY }]);
  };

  return (
    <div className="fixed inset-0 z-40 flex flex-col items-center justify-center cursor-crosshair overflow-hidden bg-green-50/20" onClick={plant}>
      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none z-0">
        <h3 className="text-black/40 tracking-[6px] text-xs font-bold mb-10 uppercase">Click to grow</h3>
        <div className="glass-panel p-10 rounded-[40px] max-w-xl text-3xl font-serif italic text-black/60 text-center">
          "{text}"
        </div>
      </div>

      {flowers.map((f) => (
        <div key={f.id} className="absolute pointer-events-none animate-bloom origin-bottom" style={{ left: f.x - 40, top: f.y - 80 }}>
           <svg width="80" height="80" viewBox="0 0 100 100" style={{ filter: 'drop-shadow(0 10px 10px rgba(0,0,0,0.1))' }}>
              <path d="M50 100 L50 60" stroke="#2ecc71" strokeWidth="6" strokeLinecap="round"/>
              <path d="M50 80 Q70 70 80 50 Q60 60 50 80" fill="#27ae60"/>
              <path d="M50 70 Q30 60 20 40 Q40 50 50 70" fill="#27ae60"/>
              
              <circle cx="50" cy="30" r="15" fill="#f1c40f"/>
              <path d="M50 30 Q50 0 30 10 Q40 20 50 30" fill="#ff7675"/>
              <path d="M50 30 Q50 0 70 10 Q60 20 50 30" fill="#ff7675"/>
              <path d="M50 30 Q20 30 25 50 Q40 40 50 30" fill="#ff7675"/>
              <path d="M50 30 Q80 30 75 50 Q60 40 50 30" fill="#ff7675"/>
           </svg>
        </div>
      ))}
    </div>
  );
}

function AnimStars({ text }: any) {
  const [stars, setStars] = useState<{id:number, x:number, y:number}[]>([]);
  const idCounter = useRef(0);

  const addStar = (e: React.MouseEvent) => {
    const id = idCounter.current++;
    setStars(prev => [...prev, { id, x: e.clientX, y: e.clientY }]);
  };

  return (
    <div className="fixed inset-0 z-40 flex flex-col items-center justify-center cursor-crosshair overflow-hidden transition-colors duration-1000 bg-[#0a0a1a]" onClick={addStar}>
      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none z-0">
        <h3 className="text-white/40 tracking-[6px] text-xs font-bold mb-10 uppercase">Connect the stars</h3>
        <div className="p-10 max-w-xl text-3xl font-serif italic text-white/80 text-center">
          "{text}"
        </div>
      </div>

      <svg className="absolute inset-0 pointer-events-none" style={{ zIndex: 1 }}>
        {stars.map((s, i) => i > 0 && (
          <line 
            key={`l-${s.id}`} 
            x1={stars[i-1].x} y1={stars[i-1].y} 
            x2={s.x} y2={s.y} 
            stroke="rgba(255,255,255,0.2)" strokeWidth="1" strokeDasharray="5,5" 
            className="animate-fade-in"
          />
        ))}
      </svg>

      {stars.map((s) => (
        <div key={s.id} className="absolute pointer-events-none animate-twinkle" style={{ left: s.x - 15, top: s.y - 15, zIndex: 2 }}>
           <svg width="30" height="30" viewBox="0 0 50 50" style={{ filter: 'drop-shadow(0 0 10px rgba(255,255,255,0.8))' }}>
              <path d="M25 0 L30 20 L50 25 L30 30 L25 50 L20 30 L0 25 L20 20 Z" fill="#fff"/>
           </svg>
        </div>
      ))}
    </div>
  );
}

// --- POST RELEASE ---

function ReleaseCheck({ onNext, onReanalyze, theme }: any) {
  const [showInput, setShowInput] = useState(false);
  const [val, setVal] = useState('');

  if (showInput) {
    return (
      <div className="text-center animate-fade-in max-w-xl mx-auto glass-panel p-12 rounded-[40px]">
        <h2 className="text-3xl font-serif font-bold mb-8 text-black/80">Just one line—how does it feel now?</h2>
        <input 
          autoFocus
          className="w-full bg-white/40 border border-white/60 rounded-2xl p-6 text-xl text-black/80 placeholder-black/30 focus:outline-none focus:bg-white/60 mb-8 text-center transition-all shadow-inner"
          placeholder="I feel a bit lighter..."
          value={val}
          onChange={e=>setVal(e.target.value)}
          onKeyDown={e => e.key==='Enter' && val && onReanalyze(val)}
        />
        <button 
          onClick={() => onReanalyze(val)}
          disabled={!val}
          className="px-10 py-4 bg-white/80 hover:bg-white text-black font-bold tracking-[0.2em] uppercase rounded-full disabled:opacity-50 transition-all shadow-md"
        >
          SUBMIT
        </button>
      </div>
    );
  }

  return (
    <div className="text-center animate-fade-in">
      <h1 className="text-4xl md:text-5xl font-serif font-bold mb-16" style={{ color: theme.textPrimary }}>Kuch release hua?<br/><span className="font-light text-black/50 text-3xl">Ya aur chahiye?</span></h1>
      <div className="flex flex-col md:flex-row justify-center gap-6">
        <button onClick={() => setShowInput(true)} className="glass-panel px-10 py-6 rounded-full font-bold text-lg text-black/70 hover:bg-white/80 hover:-translate-y-1 transition-all">
          Yes, better
        </button>
        <button onClick={() => setShowInput(true)} className="glass-panel px-10 py-6 rounded-full font-bold text-lg text-black/60 hover:bg-white/80 hover:-translate-y-1 transition-all">
          A little bit
        </button>
        <button onClick={() => onNext('NO')} className="glass-panel px-10 py-6 rounded-full font-bold text-lg text-black/50 hover:bg-white/80 hover:-translate-y-1 transition-all">
          No, I need more
        </button>
      </div>
    </div>
  );
}

function CalmMode({ moodData, calmData, onLoad, onNext, theme }: any) {
  useEffect(() => {
    if (!calmData) onLoad();
  }, [calmData]);

  return (
    <div className="animate-fade-in relative z-10 w-full max-w-5xl mx-auto py-12">
      <div className="text-center mb-24">
        <h2 className="text-2xl font-light tracking-[0.2em] text-black/40 uppercase">Okay. Ab thoda better.</h2>
      </div>

      {!calmData ? (
        <div className="flex justify-center items-center h-40">
          <div className="w-16 h-16 rounded-full border border-black/10 border-t-black/40 animate-spin" />
        </div>
      ) : (
        <div className="space-y-24">
          <div className="text-center max-w-4xl mx-auto relative px-8">
             <div className="text-8xl text-black/10 font-serif absolute -top-8 -left-4 leading-none">"</div>
             <p className="text-3xl md:text-5xl font-serif italic font-medium leading-[1.4] text-black/80 mb-8 relative z-10">
               {calmData.quote}
             </p>
             <p className="text-sm text-black/40 tracking-[0.2em] uppercase font-bold">
               {calmData.quote_reasoning}
             </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {calmData.solutions?.map((sol: any, i: number) => (
              <div 
                key={i} 
                className="glass-panel rounded-[32px] p-10 opacity-0 animate-fade-in-up"
                style={{ animationDelay: `${i * 0.2}s` }}
              >
                <div className="text-[10px] font-bold text-black/40 tracking-[3px] mb-6 uppercase border-b border-black/10 pb-4">
                  0{i+1} — {sol.title}
                </div>
                <p className="text-black/70 leading-relaxed font-light text-lg">{sol.description}</p>
              </div>
            ))}
          </div>

          <div className="text-center pt-12">
            <button onClick={onNext} className="px-14 py-5 bg-black/5 hover:bg-white/80 text-black/80 font-bold tracking-[0.2em] uppercase rounded-full hover:scale-105 transition-all shadow-sm border border-black/10 backdrop-blur-md">
              FINISH
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function FinalScreen({ moodData, initialScore, finalScore, calmData, onReset, theme }: any) {
  const shift = initialScore - finalScore;
  
  return (
    <div className="animate-fade-in max-w-3xl mx-auto w-full text-center">
      <h1 className="text-sm font-bold tracking-[8px] text-black/40 uppercase mb-16">Session Complete</h1>
      
      <div className="glass-panel rounded-[40px] p-12 mb-16 relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-black/20 to-transparent" />
        
        <div className="flex flex-col md:flex-row items-center justify-between mb-12 pb-12 border-b border-black/10 gap-8">
          <div className="text-left">
            <div className="text-[10px] text-black/40 tracking-[3px] font-bold mb-2 uppercase">Original State</div>
            <div className="text-3xl font-serif font-bold uppercase text-black/80">{moodData.mood}</div>
          </div>
          
          <div className="text-right">
            <div className="flex items-center gap-6 text-5xl font-serif">
              <span className="text-black/30 line-through decoration-1">{initialScore}</span>
              <span className="text-black/20 text-3xl">→</span>
              <span className={cn("font-bold", shift > 0 ? "text-[#276749]" : "text-black/60")}>{finalScore}</span>
            </div>
            {shift > 0 && <div className="text-xs text-[#276749] mt-3 font-bold tracking-widest uppercase">▼ {shift} POINT SHIFT</div>}
          </div>
        </div>
        
        <div className="text-left">
          <div className="text-[10px] text-black/40 tracking-[3px] font-bold mb-4 uppercase">Your Reminder</div>
          <div className="text-2xl text-black/70 font-serif italic">"{calmData.quote}"</div>
        </div>
      </div>
      
      <button 
        onClick={onReset}
        className="text-black/50 hover:text-black/80 font-bold tracking-[0.2em] uppercase text-sm transition-colors border-b border-black/20 pb-1 hover:border-black/50"
      >
        START FRESH
      </button>
    </div>
  );
}
