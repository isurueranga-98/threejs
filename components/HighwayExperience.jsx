"use client";

import dynamic from "next/dynamic";
import { useCallback, useState } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, BrainCircuit, BriefcaseBusiness, CarFront, CircleGauge, Code2, Info, RotateCcw, Sparkles, X } from "lucide-react";

const HighwayScene = dynamic(() => import("./HighwayScene"), { ssr: false });
const emptyControls = { accelerate: false, brake: false, left: false, right: false };
const portfolioContent = {
  about: { eyebrow: "Profile / 01", title: "Hello, I’m Alex.", icon: Sparkles, body: "AI engineer focused on building useful, reliable intelligent systems—from research prototypes to production platforms.", tags: ["Colombo, LK", "Open to work"] },
  experience: { eyebrow: "Experience / 02", title: "4+ years in applied AI.", icon: BriefcaseBusiness, body: "Senior AI Engineer at Neural Systems Lab. Previously built computer-vision pipelines and recommendation systems at Vertex Digital.", tags: ["LLM systems", "Computer vision"] },
  projects: { eyebrow: "Selected work / 03", title: "Ideas shipped as products.", icon: Code2, body: "RAG Atlas answers questions across enterprise knowledge. VisionGuard detects safety risks from live video with real-time edge inference.", tags: ["RAG Atlas", "VisionGuard"] },
  stack: { eyebrow: "Capabilities / 04", title: "Research to production.", icon: BrainCircuit, body: "Python, PyTorch, Transformers, LangChain, vector databases, FastAPI, Docker, Kubernetes, AWS and production MLOps.", tags: ["Generative AI", "MLOps"] },
};

export default function HighwayExperience() {
  const [active, setActive] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [telemetry, setTelemetry] = useState({ speed: 0, reverse: false });
  const [mobile, setMobile] = useState(emptyControls);
  const [portfolioCard, setPortfolioCard] = useState(null);
  const [visited, setVisited] = useState([]);

  const control = (name, value) => setMobile((current) => ({ ...current, [name]: value }));
  const hold = (name) => ({
    onPointerDown: (event) => { event.currentTarget.setPointerCapture?.(event.pointerId); control(name, true); },
    onPointerUp: () => control(name, false),
    onPointerCancel: () => control(name, false),
    onPointerLeave: () => control(name, false),
  });
  const pause = useCallback(() => { setActive(false); setMobile(emptyControls); }, []);
  const discoverCheckpoint = useCallback((stop) => {
    setPortfolioCard({ ...portfolioContent[stop.id], id: stop.id });
    setVisited((current) => current.includes(stop.id) ? current : [...current, stop.id]);
  }, []);
  const CardIcon = portfolioCard?.icon;

  return (
    <main className="relative h-[100svh] min-h-[560px] overflow-hidden bg-[#071821] text-white">
      <HighwayScene active={active} mobile={mobile} onUnlock={pause} onTelemetry={setTelemetry} onCheckpoint={discoverCheckpoint} />
      <div className="vignette pointer-events-none absolute inset-0" />
      <div className="grain pointer-events-none absolute inset-0 opacity-[.07] mix-blend-overlay" />

      <header className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between p-5 md:p-8">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-sm border border-[#16e6d1]/40 bg-[#07141d]/70 text-[9px] font-black leading-none text-[#16e6d1] backdrop-blur-md">AI<br />01</div>
          <div><div className="text-[10px] font-bold uppercase tracking-[.22em]">Alex / AI Engineer</div><div className="mt-1 flex items-center gap-1.5 text-[8px] uppercase tracking-[.16em] text-white/55"><span className={`h-1 w-1 rounded-full ${active ? "animate-pulse bg-[#16e6d1]" : "bg-[#7c5cff]"}`} /> {active ? `Portfolio route · ${visited.length}/4` : "Interactive portfolio"}</div></div>
        </div>
        <button onClick={() => setAboutOpen(true)} className="pointer-events-auto grid h-10 w-10 place-items-center rounded-full border border-white/25 bg-black/20 backdrop-blur-md transition-colors hover:bg-white hover:text-black" aria-label="Open game information"><Info size={15} /></button>
      </header>

      {active && (
        <>
          <div className="pointer-events-none absolute bottom-7 right-6 z-20 flex items-end gap-4 md:bottom-8 md:right-8">
            <div className="text-right"><div className="text-[8px] font-bold uppercase tracking-[.2em] text-white/45">{telemetry.reverse ? "Reverse" : "Speed"}</div><div className="font-display text-5xl tabular-nums leading-none tracking-[-.06em]">{String(telemetry.speed).padStart(2, "0")}</div><div className="mt-1 text-[8px] font-bold uppercase tracking-[.2em] text-white/45">km/h</div></div>
            <CircleGauge className="mb-2 text-[#16e6d1]" size={28} strokeWidth={1.2} />
          </div>
          <div className="pointer-events-none absolute bottom-7 left-7 z-20 hidden md:block"><div className="mb-2 text-[8px] font-bold uppercase tracking-[.2em] text-white/45">Drive controls</div><div className="flex items-end gap-4"><div className="grid grid-cols-3 gap-1 text-[9px] font-bold"><span /><kbd className="key">W</kbd><span /><kbd className="key">A</kbd><kbd className="key">S</kbd><kbd className="key">D</kbd></div><div className="pb-1 text-[8px] uppercase leading-5 tracking-[.14em] text-white/50">Space — brake<br />R — reset · Esc — pause</div></div></div>
          <div className="pointer-events-none absolute left-1/2 top-1/2 z-20 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/60" />
        </>
      )}

      {!active && !aboutOpen && (
        <section className="absolute inset-0 z-10 flex items-end bg-[linear-gradient(90deg,rgba(8,12,9,.78),rgba(8,12,9,.05)_75%)] p-6 pb-16 md:items-center md:p-10">
          <div className="max-w-2xl">
            <div className="mb-5 flex items-center gap-2 text-[9px] font-bold uppercase tracking-[.25em] text-[#16e6d1]"><BrainCircuit size={16} /> AI engineer · Interactive portfolio</div>
            <h1 className="font-display text-[clamp(4rem,9vw,8.5rem)] leading-[.76] tracking-[-.065em]">Drive through<br /><em className="font-normal text-[#b9fff8]">my work.</em></h1>
            <p className="mt-7 max-w-md text-xs leading-6 text-white/60 md:text-sm">Follow the glowing signals across the neighborhood. Each checkpoint reveals a part of my story—from applied AI experience to projects and technical capabilities.</p>
            <button id="enter-city" onClick={() => setActive(true)} className="mt-8 flex items-center gap-4 rounded-full bg-[#16e6d1] px-7 py-4 text-[10px] font-black uppercase tracking-[.2em] text-[#041416] shadow-[0_0_35px_rgba(22,230,209,.22)] transition-transform hover:scale-[1.03] active:scale-95"><CarFront size={18} /> Explore portfolio <span className="ml-3 text-black/45">↗</span></button>
            <div className="mt-5 hidden items-center gap-2 text-[8px] uppercase tracking-[.16em] text-white/40 md:flex">Camera follows the rover · WASD to drive</div>
          </div>
        </section>
      )}

      {active && <div className="absolute inset-x-4 bottom-5 z-30 flex items-end justify-between md:hidden">
        <div className="flex gap-2"><button className="drive-key" aria-label="Steer left" {...hold("left")}><ArrowLeft size={24} /></button><button className="drive-key" aria-label="Steer right" {...hold("right")}><ArrowRight size={24} /></button></div>
        <div className="flex gap-2"><button className="drive-key bg-[#803326]/70" aria-label="Brake or reverse" {...hold("brake")}><ArrowDown size={24} /></button><button className="drive-key bg-[#245d36]/70" aria-label="Accelerate" {...hold("accelerate")}><ArrowUp size={24} /></button></div>
      </div>}

      {portfolioCard && active && <aside className="portfolio-card absolute right-5 top-24 z-30 w-[calc(100%-2.5rem)] max-w-sm overflow-hidden rounded-2xl border border-[#16e6d1]/25 bg-[#06131c]/90 p-6 shadow-[0_24px_80px_rgba(0,0,0,.45)] backdrop-blur-xl md:right-8 md:top-1/2 md:-translate-y-1/2 md:p-7" aria-live="polite">
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#16e6d1] to-transparent" />
        <div className="mb-7 flex items-start justify-between"><div className="grid h-10 w-10 place-items-center rounded-xl border border-[#16e6d1]/20 bg-[#16e6d1]/10 text-[#16e6d1]">{CardIcon && <CardIcon size={19} />}</div><button onClick={() => setPortfolioCard(null)} className="grid h-8 w-8 place-items-center rounded-full border border-white/15 text-white/55 hover:bg-white hover:text-[#06131c]" aria-label="Close portfolio card"><X size={14} /></button></div>
        <div className="text-[8px] font-black uppercase tracking-[.24em] text-[#16e6d1]">{portfolioCard.eyebrow}</div>
        <h2 className="mt-4 font-display text-4xl leading-[.9] tracking-[-.045em] text-[#effffc]">{portfolioCard.title}</h2>
        <p className="mt-5 text-xs leading-6 text-white/58">{portfolioCard.body}</p>
        <div className="mt-6 flex flex-wrap gap-2">{portfolioCard.tags.map((tag) => <span key={tag} className="rounded-full border border-[#7c5cff]/35 bg-[#7c5cff]/10 px-3 py-1.5 text-[8px] font-bold uppercase tracking-[.14em] text-[#c9c0ff]">{tag}</span>)}</div>
        <div className="mt-7 flex items-center justify-between border-t border-white/10 pt-4 text-[8px] uppercase tracking-[.16em] text-white/35"><span>Checkpoint discovered</span><span>{visited.length} / 4</span></div>
      </aside>}

      {aboutOpen && <div className="absolute inset-0 z-40 flex justify-end bg-[#02080d]/70 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Driving instructions"><aside className="relative h-full w-full max-w-md border-l border-[#16e6d1]/15 bg-[#07141d] p-9 text-white md:p-12"><button onClick={() => setAboutOpen(false)} className="absolute right-7 top-7 grid h-10 w-10 place-items-center rounded-full border border-white/20 hover:bg-[#16e6d1] hover:text-[#06131c]" aria-label="Close instructions"><X size={17} /></button><div className="mt-20 text-[9px] font-bold uppercase tracking-[.2em] text-[#16e6d1]">Driver manual / 001</div><h2 className="mt-6 font-display text-6xl leading-[.82] tracking-[-.055em]">Road<br /><em className="text-[#b9fff8]">ready.</em></h2><div className="mt-9 border-t border-white/15 pt-6 text-[10px] uppercase leading-7 tracking-[.12em] text-white/55"><b className="text-white">Keyboard</b><br />W / ↑ — Accelerate<br />S / ↓ — Brake & reverse<br />A D / ← → — Steer<br />Space — Handbrake<br />R — Reset vehicle<br />Escape — Pause</div><button onClick={() => { setAboutOpen(false); setActive(true); }} className="mt-9 flex items-center gap-2 text-[9px] font-bold uppercase tracking-[.18em] text-[#16e6d1]"><RotateCcw size={14} /> Return to road</button><div className="absolute bottom-9 text-[9px] leading-5 text-white/35">City: <a className="underline" href="https://sketchfab.com/mortalityrexotable" target="_blank" rel="noreferrer">golukumar</a> · Sketchfab Standard<br />Vehicle: <a className="underline" href="https://sketchfab.com/abhayexe" target="_blank" rel="noreferrer">abhayexe</a> · CC BY 4.0</div></aside></div>}
    </main>
  );
}
