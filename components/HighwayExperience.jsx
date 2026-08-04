"use client";

import dynamic from "next/dynamic";
import { useCallback, useState } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, BriefcaseBusiness, Building2, CircleGauge, Code2, Database, GitBranch, Info, MapPin, Rocket, RotateCcw, Server, UserRound, Workflow, X } from "lucide-react";

const HighwayScene = dynamic(() => import("./HighwayScene"), { ssr: false });
const emptyControls = { accelerate: false, brake: false, left: false, right: false };
export default function HighwayExperience() {
  const [active, setActive] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [telemetry, setTelemetry] = useState({ speed: 0, reverse: false });
  const [mobile, setMobile] = useState(emptyControls);
  const [profileOpen, setProfileOpen] = useState(false);
  const [experienceOpen, setExperienceOpen] = useState(false);

  const control = (name, value) => setMobile((current) => ({ ...current, [name]: value }));
  const hold = (name) => ({
    onPointerDown: (event) => { event.currentTarget.setPointerCapture?.(event.pointerId); control(name, true); },
    onPointerUp: () => control(name, false),
    onPointerCancel: () => control(name, false),
    onPointerLeave: () => control(name, false),
  });
  const pause = useCallback(() => { setActive(false); setMobile(emptyControls); }, []);
  const showProfile = useCallback((isNearby) => {
    if (!isNearby) return;
    setMobile(emptyControls);
    setActive(false);
    setProfileOpen(true);
  }, []);
  const closeProfile = useCallback(() => {
    setProfileOpen(false);
    setActive(true);
  }, []);
  const showExperience = useCallback((isNearby) => {
    if (!isNearby) return;
    setMobile(emptyControls);
    setActive(false);
    setExperienceOpen(true);
  }, []);
  const closeExperience = useCallback(() => {
    setExperienceOpen(false);
    setActive(true);
  }, []);
  const stackItems = [
    { icon: Server, label: "Infrastructure", value: "Cloud native" },
    { icon: Workflow, label: "Pipelines", value: "CI/CD for ML" },
    { icon: Database, label: "Monitoring", value: "Model + system health" },
    { icon: GitBranch, label: "Delivery", value: "Reliable releases" },
  ];

  return (
    <main className="relative h-[100svh] min-h-[560px] overflow-hidden bg-[#071821] text-white">
      <HighwayScene active={active} mobile={mobile} onUnlock={pause} onTelemetry={setTelemetry} onProfileProximity={showProfile} onExperienceProximity={showExperience} />
      <div className="vignette pointer-events-none absolute inset-0" />
      <div className="grain pointer-events-none absolute inset-0 opacity-[.07] mix-blend-overlay" />

      <header className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between p-5 md:p-8">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-sm border border-[#16e6d1]/40 bg-[#07141d]/70 text-[#16e6d1] backdrop-blur-md"><Code2 size={17} /></div>
          <div><div className="text-[10px] font-bold uppercase tracking-[.22em]">Isuru Eranga</div><div className="mt-1 flex items-center gap-1.5 text-[8px] uppercase tracking-[.16em] text-white/55"><span className={`h-1 w-1 rounded-full ${active ? "animate-pulse bg-[#16e6d1]" : "bg-[#7c5cff]"}`} /> {active ? "Portfolio flight active" : "MLOps portfolio"}</div></div>
        </div>
        <button onClick={() => setAboutOpen(true)} className="pointer-events-auto grid h-10 w-10 place-items-center rounded-full border border-white/25 bg-black/20 backdrop-blur-md transition-colors hover:bg-white hover:text-black" aria-label="Open game information"><Info size={15} /></button>
      </header>

      {active && (
        <>
          <div className="pointer-events-none absolute bottom-7 right-6 z-20 flex items-end gap-4 md:bottom-8 md:right-8">
            <div className="text-right"><div className="text-[8px] font-bold uppercase tracking-[.2em] text-white/45">{telemetry.reverse ? "Reverse" : "Speed"}</div><div className="font-display text-5xl tabular-nums leading-none tracking-[-.06em]">{String(telemetry.speed).padStart(2, "0")}</div><div className="mt-1 text-[8px] font-bold uppercase tracking-[.2em] text-white/45">km/h</div></div>
            <CircleGauge className="mb-2 text-[#16e6d1]" size={28} strokeWidth={1.2} />
          </div>
          <div className="pointer-events-none absolute bottom-7 left-7 z-20 hidden md:block"><div className="mb-2 text-[8px] font-bold uppercase tracking-[.2em] text-white/45">Hover controls</div><div className="flex items-end gap-4"><div className="grid grid-cols-3 gap-1 text-[9px] font-bold"><span /><kbd className="key">W</kbd><span /><kbd className="key">A</kbd><kbd className="key">S</kbd><kbd className="key">D</kbd></div><div className="pb-1 text-[8px] uppercase leading-5 tracking-[.14em] text-white/50">Space — air brake<br />R — reset · Esc — pause</div></div></div>
          <div className="pointer-events-none absolute left-1/2 top-1/2 z-20 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/60" />
        </>
      )}

      {!active && !aboutOpen && !profileOpen && !experienceOpen && (
        <section className="absolute inset-0 z-10 flex items-end bg-[radial-gradient(circle_at_72%_42%,rgba(22,230,209,.14),transparent_34%),linear-gradient(90deg,rgba(3,9,14,.88),rgba(3,9,14,.54)_48%,rgba(3,9,14,.12)_82%)] p-5 pb-10 md:items-center md:p-10">
          <div className="grid w-full items-end gap-8 md:grid-cols-[minmax(0,1.1fr)_minmax(310px,.62fr)] md:items-center">
            <div className="max-w-3xl">
              <div className="mb-5 flex flex-wrap items-center gap-3 text-[9px] font-black uppercase tracking-[.22em] text-[#16e6d1]">
                <span className="flex items-center gap-2"><Server size={15} /> MLOps Engineer</span>
                <span className="hidden h-px w-10 bg-[#16e6d1]/35 md:block" />
                <span className="text-white/48">Spera Labs · Sri Lanka</span>
              </div>
              <h1 className="font-display text-[clamp(3.8rem,9vw,8.8rem)] leading-[.78] tracking-[-.06em] text-[#f3fffc]">Isuru<br /><em className="font-normal text-[#b9fff8]">Eranga.</em></h1>
              <p className="mt-7 max-w-xl text-sm leading-7 text-white/68 md:text-base">I build production-ready machine learning systems: deployment workflows, automation, monitoring, and infrastructure that keep models reliable after launch.</p>
              <div className="mt-7 flex flex-wrap gap-2">
                {["Model deployment", "CI/CD", "Observability", "Infrastructure automation"].map((item) => <span key={item} className="border border-white/12 bg-white/[.06] px-3 py-2 text-[8px] font-bold uppercase tracking-[.14em] text-white/62 backdrop-blur-md">{item}</span>)}
              </div>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button id="enter-city" onClick={() => setActive(true)} className="flex items-center gap-4 rounded-full bg-[#16e6d1] px-7 py-4 text-[10px] font-black uppercase tracking-[.2em] text-[#041416] shadow-[0_0_35px_rgba(22,230,209,.24)] transition-transform hover:scale-[1.03] active:scale-95"><Rocket size={18} /> Launch portfolio</button>
                <button onClick={() => setAboutOpen(true)} className="flex items-center gap-3 rounded-full border border-white/18 bg-black/20 px-6 py-4 text-[10px] font-black uppercase tracking-[.18em] text-white/70 backdrop-blur-md transition-colors hover:border-[#16e6d1]/45 hover:text-[#b9fff8]"><Info size={15} /> Pilot manual</button>
              </div>
            </div>

            <aside className="hidden border border-white/12 bg-[#031017]/62 p-5 shadow-[0_24px_80px_rgba(0,0,0,.35)] backdrop-blur-md md:block">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div>
                  <div className="text-[8px] font-black uppercase tracking-[.22em] text-[#16e6d1]">Production ML stack</div>
                  <div className="mt-1 text-[9px] uppercase tracking-[.14em] text-white/40">Portfolio checkpoints online</div>
                </div>
                <CircleGauge size={25} className="text-[#16e6d1]" strokeWidth={1.3} />
              </div>
              <div className="mt-4 grid gap-3">
                {stackItems.map(({ icon: Icon, label, value }) => (
                  <div key={label} className="grid grid-cols-[34px_1fr] items-center gap-3 border border-white/8 bg-white/[.045] p-3">
                    <div className="grid h-8 w-8 place-items-center border border-[#16e6d1]/20 bg-[#16e6d1]/8 text-[#16e6d1]"><Icon size={15} /></div>
                    <div>
                      <div className="text-[8px] font-black uppercase tracking-[.18em] text-white/42">{label}</div>
                      <div className="mt-1 text-[11px] font-semibold text-white/82">{value}</div>
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-5 border-t border-white/10 pt-4 text-[9px] uppercase leading-5 tracking-[.14em] text-white/42">Enter the city to discover profile and experience points placed along the road.</div>
            </aside>
          </div>
        </section>
      )}

      {active && <div className="absolute inset-x-4 bottom-5 z-30 flex items-end justify-between md:hidden">
        <div className="flex gap-2"><button className="drive-key" aria-label="Steer left" {...hold("left")}><ArrowLeft size={24} /></button><button className="drive-key" aria-label="Steer right" {...hold("right")}><ArrowRight size={24} /></button></div>
        <div className="flex gap-2"><button className="drive-key bg-[#803326]/70" aria-label="Brake or reverse" {...hold("brake")}><ArrowDown size={24} /></button><button className="drive-key bg-[#245d36]/70" aria-label="Accelerate" {...hold("accelerate")}><ArrowUp size={24} /></button></div>
      </div>}

      {profileOpen && <div className="absolute inset-0 z-40 grid place-items-center bg-[#02080d]/72 p-5 backdrop-blur-md" role="dialog" aria-modal="true" aria-label="About Isuru Eranga"><aside className="relative w-full max-w-md overflow-hidden rounded-2xl border border-[#16e6d1]/30 bg-[#04121a]/95 p-7 shadow-[0_30px_110px_rgba(0,0,0,.65)] md:p-9">
          <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#16e6d1] to-transparent" />
          <div className="flex items-start justify-between"><div className="grid h-11 w-11 place-items-center rounded-xl border border-[#16e6d1]/25 bg-[#16e6d1]/10 text-[#16e6d1]"><UserRound size={20} /></div><button onClick={closeProfile} className="grid h-9 w-9 place-items-center rounded-full border border-white/15 text-white/55 transition-colors hover:bg-white hover:text-[#06131c]" aria-label="Close profile and resume flight"><X size={15} /></button></div>
          <div className="mt-7 text-[8px] font-black uppercase tracking-[.25em] text-[#16e6d1]">About me / Encounter 01</div>
          <h2 className="mt-4 font-display text-5xl leading-[.88] tracking-[-.05em] text-[#effffc]">Isuru<br /><em className="font-normal text-[#b9fff8]">Eranga.</em></h2>
          <div className="mt-7 space-y-3 border-t border-white/10 pt-6 text-[10px] uppercase tracking-[.14em] text-white/60">
            <div className="flex items-center gap-3"><Building2 size={15} className="text-[#16e6d1]" /><span><b className="text-white">MLOps Engineer</b><br />Spera Labs</span></div>
            <div className="flex items-center gap-3"><MapPin size={15} className="text-[#7c5cff]" /><span>Sri Lanka</span></div>
          </div>
          <button onClick={closeProfile} className="mt-8 flex w-full items-center justify-center gap-2 rounded-full bg-[#16e6d1] px-5 py-3.5 text-[9px] font-black uppercase tracking-[.2em] text-[#041416] transition-transform hover:scale-[1.01] active:scale-95"><Rocket size={15} /> Continue flight</button>
        </aside></div>}

      {experienceOpen && <div className="absolute inset-0 z-40 grid place-items-center bg-[#050312]/75 p-5 backdrop-blur-md" role="dialog" aria-modal="true" aria-label="Professional experience"><aside className="relative w-full max-w-lg overflow-hidden rounded-2xl border border-[#7c5cff]/35 bg-[#090719]/95 p-7 shadow-[0_30px_110px_rgba(0,0,0,.7)] md:p-9">
          <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#7c5cff] to-transparent" />
          <div className="flex items-start justify-between"><div className="grid h-11 w-11 place-items-center rounded-xl border border-[#7c5cff]/30 bg-[#7c5cff]/12 text-[#b9adff]"><BriefcaseBusiness size={20} /></div><button onClick={closeExperience} className="grid h-9 w-9 place-items-center rounded-full border border-white/15 text-white/55 transition-colors hover:bg-white hover:text-[#06131c]" aria-label="Close experience and resume flight"><X size={15} /></button></div>
          <div className="mt-7 text-[8px] font-black uppercase tracking-[.25em] text-[#9f8cff]">Experience / Encounter 02</div>
          <h2 className="mt-4 font-display text-5xl leading-[.88] tracking-[-.05em] text-[#f2efff]">MLOps<br /><em className="font-normal text-[#c9c0ff]">Engineer.</em></h2>
          <div className="mt-7 border-t border-white/10 pt-6">
            <div className="text-xs font-bold uppercase tracking-[.16em] text-white">Spera Labs</div>
            <div className="mt-1 text-[9px] uppercase tracking-[.16em] text-white/45">Sri Lanka · Current role</div>
            <p className="mt-5 text-xs leading-6 text-white/62">Building reliable machine-learning deployment workflows, infrastructure automation, monitoring, and production operations.</p>
            <div className="mt-5 flex flex-wrap gap-2">{["Model deployment", "Automation", "Monitoring", "Infrastructure"].map((skill) => <span key={skill} className="rounded-full border border-[#7c5cff]/30 bg-[#7c5cff]/10 px-3 py-1.5 text-[8px] font-bold uppercase tracking-[.12em] text-[#d6d0ff]">{skill}</span>)}</div>
          </div>
          <button onClick={closeExperience} className="mt-8 flex w-full items-center justify-center gap-2 rounded-full bg-[#7c5cff] px-5 py-3.5 text-[9px] font-black uppercase tracking-[.2em] text-white transition-transform hover:scale-[1.01] active:scale-95"><Rocket size={15} /> Continue flight</button>
        </aside></div>}

      {aboutOpen && <div className="absolute inset-0 z-40 flex justify-end bg-[#02080d]/70 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Driving instructions"><aside className="relative h-full w-full max-w-md border-l border-[#16e6d1]/15 bg-[#07141d] p-9 text-white md:p-12"><button onClick={() => setAboutOpen(false)} className="absolute right-7 top-7 grid h-10 w-10 place-items-center rounded-full border border-white/20 hover:bg-[#16e6d1] hover:text-[#06131c]" aria-label="Close instructions"><X size={17} /></button><div className="mt-20 text-[9px] font-bold uppercase tracking-[.2em] text-[#16e6d1]">Pilot manual / 001</div><h2 className="mt-6 font-display text-6xl leading-[.82] tracking-[-.055em]">Hover<br /><em className="text-[#b9fff8]">ready.</em></h2><div className="mt-9 border-t border-white/15 pt-6 text-[10px] uppercase leading-7 tracking-[.12em] text-white/55"><b className="text-white">Keyboard</b><br />W / ↑ — Accelerate<br />S / ↓ — Brake & reverse<br />A D / ← → — Steer<br />Space — Air brake<br />R — Reset hover bike<br />Escape — Pause</div><button onClick={() => { setAboutOpen(false); setActive(true); }} className="mt-9 flex items-center gap-2 text-[9px] font-bold uppercase tracking-[.18em] text-[#16e6d1]"><RotateCcw size={14} /> Return to road</button><div className="absolute bottom-9 text-[9px] leading-5 text-white/35">City: <a className="underline" href="https://sketchfab.com/mortalityrexotable" target="_blank" rel="noreferrer">golukumar</a> · Sketchfab Standard<br />Hover bike: <a className="underline" href="https://sketchfab.com/TuppsM" target="_blank" rel="noreferrer">TuppsM</a> · CC BY 4.0<br />Fantasy Knight: <a className="underline" href="https://sketchfab.com/illustros" target="_blank" rel="noreferrer">illustros</a> · Sketchfab Standard<br />Isometric Room: <a className="underline" href="https://sketchfab.com/JamesBryan21" target="_blank" rel="noreferrer">JamesBryan21</a> · CC BY 4.0</div></aside></div>}
    </main>
  );
}
