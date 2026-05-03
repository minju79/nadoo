"use client";

import { useState, useEffect } from "react";
import { 
  Plus, 
  Search, 
  Play, 
  Settings, 
  History, 
  CheckCircle2, 
  Loader2,
  ChevronRight,
  Download,
  Scissors,
  Type,
  Palette,
  Maximize,
  Layout as LayoutIcon,
  Video,
  Trash2,
  ExternalLink
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// --- Types ---
type AppState = "HOME" | "PROCESSING" | "EDITOR";
type StepStatus = "waiting" | "processing" | "completed";

interface Step {
  id: string;
  label: string;
  status: StepStatus;
}

// --- Components ---

const Sidebar = () => (
  <div className="w-64 border-r border-white/5 bg-background flex flex-col p-6 gap-8">
    <div className="flex items-center gap-3">
      <div className="w-10 h-10 bg-primary rounded-xl flex items-center justify-center font-bold text-xl shadow-lg shadow-primary/20">
        N
      </div>
      <span className="text-xl font-bold tracking-tight">NADOO <span className="text-primary">AI</span></span>
    </div>
    
    <nav className="flex flex-col gap-2">
      <SidebarItem icon={<Plus size={18} />} label="New Project" active />
      <SidebarItem icon={<History size={18} />} label="History" />
      <SidebarItem icon={<Settings size={18} />} label="Settings" />
    </nav>

    <div className="mt-auto">
      <div className="glass p-4 rounded-2xl flex flex-col gap-3">
        <div className="text-xs text-foreground/50 font-medium">USAGE PLAN</div>
        <div className="text-sm font-semibold">Pro Plan (Unlimited)</div>
        <div className="w-full bg-white/5 h-1.5 rounded-full overflow-hidden">
          <div className="bg-primary w-3/4 h-full" />
        </div>
      </div>
    </div>
  </div>
);

const SidebarItem = ({ icon, label, active = false }: { icon: React.ReactNode; label: string; active?: boolean }) => (
  <button className={cn(
    "flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200",
    active ? "bg-primary/10 text-primary font-semibold" : "text-foreground/60 hover:bg-white/5 hover:text-foreground"
  )}>
    {icon}
    <span className="text-sm">{label}</span>
  </button>
);

const ProgressBar = ({ steps }: { steps: Step[] }) => (
  <div className="flex flex-col gap-6 w-full max-w-md">
    {steps.map((step, index) => (
      <div key={step.id} className="flex items-center gap-4 group">
        <div className={cn(
          "w-8 h-8 rounded-full flex items-center justify-center border-2 transition-all duration-300",
          step.status === "completed" ? "bg-primary border-primary text-white" : 
          step.status === "processing" ? "border-primary text-primary animate-pulse" : "border-white/10 text-white/20"
        )}>
          {step.status === "completed" ? <CheckCircle2 size={18} /> : 
           step.status === "processing" ? <Loader2 size={18} className="animate-spin" /> : 
           <span className="text-xs font-bold">{index + 1}</span>}
        </div>
        <div className="flex flex-col">
          <span className={cn(
            "text-sm font-medium transition-colors",
            step.status === "completed" ? "text-foreground" : 
            step.status === "processing" ? "text-primary" : "text-white/20"
          )}>{step.label}</span>
          {step.status === "processing" && (
            <motion.div 
              initial={{ opacity: 0, y: -5 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-[10px] text-primary/70 uppercase tracking-widest font-bold mt-1"
            >
              Processing...
            </motion.div>
          )}
        </div>
      </div>
    ))}
  </div>
);

// --- Main Page ---

export default function Home() {
  const [appState, setAppState] = useState<AppState>("HOME");
  const [url, setUrl] = useState("");
  const [steps, setSteps] = useState<Step[]>([
    { id: "1", label: "Video Download", status: "waiting" },
    { id: "2", label: "Audio Extraction", status: "waiting" },
    { id: "3", label: "Speech Recognition (STT)", status: "waiting" },
    { id: "4", label: "AI Hook Analysis", status: "waiting" },
    { id: "5", label: "Generating Clip Candidates", status: "waiting" },
  ]);

  const [results, setResults] = useState<any>(null);
  const [topText, setTopText] = useState("100개 채널 키운 전문가의 고백");
  const [bottomText, setBottomText] = useState("@NADOO_CHANNEL");
  const [subtitleStyle, setSubtitleStyle] = useState({
    font: "Inter Black",
    color: "#3B82F6",
    fontSize: 24,
    uppercase: true,
    italic: true
  });

  const handleStart = async () => {
    if (!url) return;
    setAppState("PROCESSING");
    
    try {
      // Reset steps
      setSteps(prev => prev.map(s => ({ ...s, status: "waiting" })));

      // Start processing steps 1 & 2
      setSteps(prev => prev.map((s, i) => i === 0 || i === 1 ? { ...s, status: "processing" } : s));
      
      const response = await fetch("/api/process", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url })
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Failed to process video");
      
      setResults(data);

      // Finish Step 1 & 2
      setSteps(prev => prev.map((s, i) => i === 0 || i === 1 ? { ...s, status: "completed" } : s));

      // Simulate the rest of the AI steps
      for (let i = 2; i < steps.length; i++) {
        setSteps(prev => prev.map((s, idx) => idx === i ? { ...s, status: "processing" } : s));
        await new Promise(r => setTimeout(r, 1000));
        setSteps(prev => prev.map((s, idx) => idx === i ? { ...s, status: "completed" } : s));
      }

      setAppState("EDITOR");
    } catch (error: any) {
      console.error("Frontend Error:", error);
      alert(`[ERROR] ${error.message}`);
      setAppState("HOME");
    }
  };

  return (
    <main className="flex h-screen bg-background text-foreground overflow-hidden">
      <Sidebar />
      
      <div className="flex-1 flex flex-col relative overflow-hidden">
        {/* Top Navbar */}
        <header className="h-16 border-b border-white/5 flex items-center justify-between px-8 bg-background/50 backdrop-blur-md z-10">
          <div className="flex items-center gap-2 text-sm text-foreground/40">
            <span>Projects</span>
            <ChevronRight size={14} />
            <span className="text-foreground font-medium">New Automation</span>
          </div>
          <div className="flex items-center gap-4">
            <button className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center hover:bg-white/10 transition-colors">
              <Plus size={16} />
            </button>
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-primary to-secondary" />
          </div>
        </header>

        <div className="flex-1 overflow-y-auto">
          <AnimatePresence mode="wait">
            {appState === "HOME" && (
              <motion.div 
                key="home"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="max-w-4xl mx-auto pt-24 px-8 flex flex-col items-center text-center gap-12"
              >
                <div className="flex flex-col gap-4">
                  <h1 className="text-5xl font-bold tracking-tight">
                    Long-form to <span className="text-primary italic">Shorts</span> in seconds.
                  </h1>
                  <p className="text-foreground/50 text-lg max-w-xl mx-auto">
                    Transform your YouTube videos into high-engagement shorts using AI-driven context analysis.
                  </p>
                </div>

                <div className="w-full max-w-2xl relative group">
                  <div className="absolute -inset-1 bg-gradient-to-r from-primary to-secondary rounded-2xl blur opacity-20 group-focus-within:opacity-40 transition duration-500" />
                  <div className="relative glass rounded-2xl flex items-center p-2 gap-2">
                    <div className="pl-4 text-primary">
                      <Video size={24} />
                    </div>
                    <input 
                      type="text" 
                      placeholder="Paste your YouTube URL here..."
                      className="flex-1 bg-transparent border-none outline-none text-lg px-2 py-4"
                      value={url}
                      onChange={(e) => setUrl(e.target.value)}
                    />
                    <button 
                      onClick={handleStart}
                      className="bg-primary hover:bg-primary/90 text-white px-8 py-4 rounded-xl font-bold transition-all flex items-center gap-2 group/btn active:scale-95"
                    >
                      Analyze Video
                      <ChevronRight size={18} className="group-hover/btn:translate-x-1 transition-transform" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-6 w-full">
                  <FeatureCard 
                    icon={<Video className="text-primary" />}
                    title="Smart Cropping"
                    desc="Automatically tracks speakers and key visual elements."
                  />
                  <FeatureCard 
                    icon={<Type className="text-secondary" />}
                    title="AI Subtitles"
                    desc="Dynamic, animated captions that boost watch time."
                  />
                  <FeatureCard 
                    icon={<LayoutIcon className="text-accent" />}
                    title="Multi-Layout"
                    desc="Choose between Letterbox, Full, or Custom splits."
                  />
                </div>
              </motion.div>
            )}

            {appState === "PROCESSING" && (
              <motion.div 
                key="processing"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="h-full flex flex-col items-center justify-center gap-12 px-8"
              >
                <div className="flex flex-col items-center gap-4 text-center">
                  <h2 className="text-3xl font-bold">Magic in Progress...</h2>
                  <p className="text-foreground/50">Downloading video and analyzing context with AI.</p>
                </div>
                
                <ProgressBar steps={steps} />

                <div className="w-full max-w-md h-1.5 bg-white/5 rounded-full overflow-hidden">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: "100%" }}
                    transition={{ duration: 7.5, ease: "linear" }}
                    className="h-full bg-gradient-to-r from-primary to-secondary"
                  />
                </div>
              </motion.div>
            )}

            {appState === "EDITOR" && (
              <motion.div 
                key="editor"
                initial={{ opacity: 0, scale: 1.05 }}
                animate={{ opacity: 1, scale: 1 }}
                className="h-[calc(100vh-64px)] flex"
              >
                {/* Left Panel: Clips List */}
                <div className="w-80 border-r border-white/5 flex flex-col p-6 gap-6 bg-muted/30">
                  <h3 className="font-bold flex items-center gap-2">
                    <Scissors size={18} />
                    Clip Candidates <span className="bg-primary/20 text-primary text-[10px] px-2 py-0.5 rounded-full">6 FOUND</span>
                  </h3>
                  <div className="flex flex-col gap-4 overflow-y-auto">
                    {results?.clips?.map((clip: any, i: number) => (
                      <div key={clip.id} className={cn(
                        "group relative rounded-xl overflow-hidden glass transition-all cursor-pointer",
                        i === 0 ? "ring-2 ring-primary" : "opacity-60 hover:opacity-100"
                      )}>
                        <div className="aspect-video bg-white/5 relative">
                          <video 
                            src={clip.thumbnail} 
                            className="w-full h-full object-cover"
                            muted
                          />
                          <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                            <Play size={24} />
                          </div>
                          <div className="absolute bottom-2 right-2 bg-black/80 px-1.5 py-0.5 rounded text-[10px] font-mono">
                            0:{30 + i}s
                          </div>
                        </div>
                        <div className="p-3">
                          <div className="text-xs font-semibold truncate">{clip.title}</div>
                          <div className="text-[10px] text-foreground/40 mt-1">Hook Score: {clip.hookScore}/10</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Center: Video Preview */}
                <div className="flex-1 flex flex-col items-center justify-center p-12 bg-black/40 relative">
                  <div className="relative aspect-[9/16] h-full max-h-[700px] rounded-3xl overflow-hidden shadow-2xl shadow-primary/10 border border-white/10 bg-black">
                    {/* Real Video Preview */}
                    <video 
                      src={results?.videoUrl}
                      className="w-full h-full object-cover"
                      controls
                      autoPlay
                    />
                    
                    {/* Draggable Top Title */}
                    <motion.div 
                      drag
                      dragConstraints={{ top: 0, left: 0, right: 0, bottom: 0 }}
                      dragElastic={0.1}
                      initial={{ y: 80 }}
                      className="absolute left-0 w-full px-6 flex justify-center cursor-move z-20 group/overlay"
                    >
                      <div className="bg-black/80 backdrop-blur-sm border border-white/20 px-6 py-2 rounded-lg text-center shadow-xl group-active/overlay:scale-105 transition-transform">
                        <span 
                          className={cn(
                            "font-bold tracking-tight",
                            subtitleStyle.uppercase && "uppercase",
                            subtitleStyle.italic && "italic"
                          )}
                          style={{ color: subtitleStyle.color, fontSize: subtitleStyle.fontSize }}
                        >
                          {topText}
                        </span>
                      </div>
                      <div className="absolute -top-6 text-[10px] bg-primary px-2 py-0.5 rounded opacity-0 group-hover/overlay:opacity-100 transition-opacity">DRAG TO MOVE</div>
                    </motion.div>

                    {/* Draggable Bottom Channel Name */}
                    <motion.div 
                      drag
                      dragConstraints={{ top: 0, left: 0, right: 0, bottom: 0 }}
                      dragElastic={0.1}
                      initial={{ y: 550 }}
                      className="absolute left-0 w-full px-6 flex justify-center cursor-move z-20 group/overlay-bottom"
                    >
                      <div className="bg-black/80 backdrop-blur-sm border border-white/20 px-6 py-1 rounded-full text-center shadow-xl group-active/overlay-bottom:scale-105 transition-transform">
                        <span 
                          className="text-xs font-bold tracking-widest text-white/70 uppercase"
                        >
                          {bottomText}
                        </span>
                      </div>
                    </motion.div>

                    {/* Grid Guidelines */}
                    <div className="absolute inset-0 pointer-events-none opacity-20 flex">
                      <div className="w-1/3 border-r border-white/50 h-full" />
                      <div className="w-1/3 border-r border-white/50 h-full" />
                    </div>
                    <div className="absolute inset-0 pointer-events-none opacity-20 flex flex-col">
                      <div className="h-1/3 border-b border-white/50 w-full" />
                      <div className="h-1/3 border-b border-white/50 w-full" />
                    </div>
                  </div>

                  {/* Playback Controls */}
                  <div className="mt-8 glass rounded-full px-8 py-3 flex items-center gap-8">
                    <button className="hover:text-primary transition-colors"><Search size={20} /></button>
                    <button className="w-12 h-12 rounded-full bg-primary flex items-center justify-center hover:scale-105 transition-transform"><Play size={24} fill="currentColor" /></button>
                    <button className="hover:text-primary transition-colors"><Maximize size={20} /></button>
                  </div>
                </div>

                {/* Right Panel: Editor Controls */}
                <div className="w-96 border-l border-white/5 flex flex-col p-8 gap-8 bg-muted/30 overflow-y-auto">
                  <div className="flex flex-col gap-4">
                    <h4 className="text-sm font-bold uppercase tracking-widest text-foreground/40">Visual Layout</h4>
                    <div className="grid grid-cols-2 gap-3">
                      <LayoutButton icon={<Maximize size={18} />} label="Full Crop" active />
                      <LayoutButton icon={<LayoutIcon size={18} />} label="Letterbox" />
                      <LayoutButton icon={<LayoutIcon size={18} className="rotate-90" />} label="Split View" />
                      <LayoutButton icon={<Video size={18} />} label="Original" />
                    </div>
                  </div>

                  <div className="flex flex-col gap-4">
                    <h4 className="text-sm font-bold uppercase tracking-widest text-foreground/40">Text Overlays</h4>
                    <div className="flex flex-col gap-3">
                      <div className="flex flex-col gap-1.5">
                        <label className="text-[10px] font-bold text-foreground/30 ml-1">TOP TITLE</label>
                        <input 
                          type="text" 
                          value={topText}
                          onChange={(e) => setTopText(e.target.value)}
                          className="glass w-full p-3 rounded-xl text-sm outline-none border-white/10 focus:border-primary transition-colors"
                        />
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <label className="text-[10px] font-bold text-foreground/30 ml-1">BOTTOM CHANNEL</label>
                        <input 
                          type="text" 
                          value={bottomText}
                          onChange={(e) => setBottomText(e.target.value)}
                          className="glass w-full p-3 rounded-xl text-sm outline-none border-white/10 focus:border-primary transition-colors"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col gap-4">
                    <h4 className="text-sm font-bold uppercase tracking-widest text-foreground/40">Styling</h4>
                    <div className="flex flex-col gap-3">
                      <StyleControl 
                        label="Font Size" 
                        value={`${subtitleStyle.fontSize}px`} 
                        icon={<Maximize size={16} />} 
                        onClick={() => setSubtitleStyle(s => ({ ...s, fontSize: s.fontSize >= 32 ? 18 : s.fontSize + 2 }))}
                      />
                      <StyleControl 
                        label="Accent Color" 
                        value={subtitleStyle.color} 
                        icon={<Palette size={16} />} 
                        color={subtitleStyle.color}
                        onClick={() => setSubtitleStyle(s => ({ ...s, color: s.color === "#3B82F6" ? "#FFD700" : s.color === "#FFD700" ? "#10B981" : "#3B82F6" }))}
                      />
                    </div>
                  </div>

                  <div className="flex flex-col gap-4">
                    <h4 className="text-sm font-bold uppercase tracking-widest text-foreground/40">AI Analysis</h4>
                    <div className="glass rounded-xl p-4 flex flex-col gap-3">
                      <div className="text-xs font-semibold">Hook Description:</div>
                      <p className="text-xs text-foreground/60 leading-relaxed">
                        This segment introduces the core problem of manual editing and immediately presents the AI solution, creating a strong contrast.
                      </p>
                      <div className="flex flex-wrap gap-2 mt-2">
                        {["#AI", "#Automation", "#Shorts"].map(tag => (
                          <span key={tag} className="text-[10px] bg-white/5 px-2 py-1 rounded-md text-primary">{tag}</span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <button className="mt-auto w-full bg-primary hover:bg-primary/90 text-white py-4 rounded-xl font-bold flex items-center justify-center gap-2 shadow-lg shadow-primary/20">
                    <Download size={18} />
                    Export Selected Clips
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </main>
  );
}

const FeatureCard = ({ icon, title, desc }: { icon: React.ReactNode; title: string; desc: string }) => (
  <div className="glass p-6 rounded-2xl flex flex-col items-center text-center gap-3 glass-hover transition-all">
    <div className="w-12 h-12 rounded-xl bg-white/5 flex items-center justify-center mb-2">
      {icon}
    </div>
    <div className="font-bold">{title}</div>
    <div className="text-xs text-foreground/40 leading-relaxed">{desc}</div>
  </div>
);

const LayoutButton = ({ icon, label, active = false }: { icon: React.ReactNode; label: string; active?: boolean }) => (
  <button className={cn(
    "flex flex-col items-center gap-2 p-4 rounded-xl border transition-all",
    active ? "bg-primary/10 border-primary text-primary" : "border-white/5 hover:bg-white/5 text-foreground/40"
  )}>
    {icon}
    <span className="text-[10px] font-bold uppercase tracking-tight">{label}</span>
  </button>
);

const StyleControl = ({ label, value, icon, color, onClick }: { label: string; value: string; icon: React.ReactNode; color?: string; onClick?: () => void }) => (
  <button 
    onClick={onClick}
    className="flex items-center justify-between p-3 rounded-xl border border-white/5 bg-white/2 hover:bg-white/5 transition-colors text-left"
  >
    <div className="flex items-center gap-3">
      <div className="text-foreground/40">{icon}</div>
      <div className="text-xs font-medium">{label}</div>
    </div>
    <div className="flex items-center gap-2">
      {color && <div className="w-3 h-3 rounded-full" style={{ backgroundColor: color }} />}
      <span className="text-xs font-bold text-foreground/60">{value}</span>
      <ChevronRight size={14} className="text-foreground/20" />
    </div>
  </button>
);
