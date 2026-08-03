"use client";

import dynamic from "next/dynamic";
import { useCallback, useState } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, CarFront, CircleGauge, Info, RotateCcw, X } from "lucide-react";

const HighwayScene = dynamic(() => import("./HighwayScene"), { ssr: false });
const emptyControls = { accelerate: false, brake: false, left: false, right: false };

export default function HighwayExperience() {
  const [active, setActive] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [telemetry, setTelemetry] = useState({ speed: 0, reverse: false });
  const [mobile, setMobile] = useState(emptyControls);

  const control = (name, value) => setMobile((current) => ({ ...current, [name]: value }));
  const hold = (name) => ({
    onPointerDown: (event) => { event.currentTarget.setPointerCapture?.(event.pointerId); control(name, true); },
    onPointerUp: () => control(name, false),
    onPointerCancel: () => control(name, false),
    onPointerLeave: () => control(name, false),
  });
  const pause = useCallback(() => { setActive(false); setMobile(emptyControls); }, []);

  return (
    <main className="relative h-[100svh] min-h-[560px] overflow-hidden bg-[#aeb8b8] text-white">
      <HighwayScene active={active} mobile={mobile} onUnlock={pause} onTelemetry={setTelemetry} />
      <div className="vignette pointer-events-none absolute inset-0" />
      <div className="grain pointer-events-none absolute inset-0 opacity-[.07] mix-blend-overlay" />

      <header className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between p-5 md:p-8">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-sm border border-white/30 bg-black/25 text-[9px] font-black leading-none backdrop-blur-md">I<br />95</div>
          <div><div className="text-[10px] font-bold uppercase tracking-[.22em]">Rover / New York</div><div className="mt-1 flex items-center gap-1.5 text-[8px] uppercase tracking-[.16em] text-white/55"><span className={`h-1 w-1 rounded-full ${active ? "animate-pulse bg-[#71e68d]" : "bg-[#ec5b38]"}`} /> {active ? "Vehicle active" : "Awaiting driver"}</div></div>
        </div>
        <button onClick={() => setAboutOpen(true)} className="pointer-events-auto grid h-10 w-10 place-items-center rounded-full border border-white/25 bg-black/20 backdrop-blur-md transition-colors hover:bg-white hover:text-black" aria-label="Open game information"><Info size={15} /></button>
      </header>

      {active && (
        <>
          <div className="pointer-events-none absolute bottom-7 right-6 z-20 flex items-end gap-4 md:bottom-8 md:right-8">
            <div className="text-right"><div className="text-[8px] font-bold uppercase tracking-[.2em] text-white/45">{telemetry.reverse ? "Reverse" : "Speed"}</div><div className="font-display text-5xl tabular-nums leading-none tracking-[-.06em]">{String(telemetry.speed).padStart(2, "0")}</div><div className="mt-1 text-[8px] font-bold uppercase tracking-[.2em] text-white/45">km/h</div></div>
            <CircleGauge className="mb-2 text-[#ec5b38]" size={28} strokeWidth={1.2} />
          </div>
          <div className="pointer-events-none absolute bottom-7 left-7 z-20 hidden md:block"><div className="mb-2 text-[8px] font-bold uppercase tracking-[.2em] text-white/45">Drive controls</div><div className="flex items-end gap-4"><div className="grid grid-cols-3 gap-1 text-[9px] font-bold"><span /><kbd className="key">W</kbd><span /><kbd className="key">A</kbd><kbd className="key">S</kbd><kbd className="key">D</kbd></div><div className="pb-1 text-[8px] uppercase leading-5 tracking-[.14em] text-white/50">Space — brake<br />R — reset · Esc — pause</div></div></div>
          <div className="pointer-events-none absolute left-1/2 top-1/2 z-20 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/60" />
        </>
      )}

      {!active && !aboutOpen && (
        <section className="absolute inset-0 z-10 flex items-end bg-[linear-gradient(90deg,rgba(8,12,9,.78),rgba(8,12,9,.05)_75%)] p-6 pb-16 md:items-center md:p-10">
          <div className="max-w-2xl">
            <div className="mb-5 flex items-center gap-2 text-[9px] font-bold uppercase tracking-[.25em] text-[#ff7655]"><CarFront size={16} /> Road driving experience</div>
            <h1 className="font-display text-[clamp(4rem,9vw,8.5rem)] leading-[.76] tracking-[-.065em]">Drive the<br /><em className="font-normal">interstate.</em></h1>
            <p className="mt-7 max-w-md text-xs leading-6 text-white/60 md:text-sm">Take control of the LPRV Rover and drive New York’s I—95. Stay on the road, navigate barriers, and explore the interchange.</p>
            <button id="enter-city" onClick={() => setActive(true)} className="mt-8 flex items-center gap-4 rounded-full bg-[#ec5b38] px-7 py-4 text-[10px] font-black uppercase tracking-[.2em] transition-transform hover:scale-[1.03] active:scale-95"><CarFront size={18} /> Start driving <span className="ml-3 text-white/55">↗</span></button>
            <div className="mt-5 hidden items-center gap-2 text-[8px] uppercase tracking-[.16em] text-white/40 md:flex">Camera follows the rover · WASD to drive</div>
          </div>
        </section>
      )}

      {active && <div className="absolute inset-x-4 bottom-5 z-30 flex items-end justify-between md:hidden">
        <div className="flex gap-2"><button className="drive-key" aria-label="Steer left" {...hold("left")}><ArrowLeft size={24} /></button><button className="drive-key" aria-label="Steer right" {...hold("right")}><ArrowRight size={24} /></button></div>
        <div className="flex gap-2"><button className="drive-key bg-[#803326]/70" aria-label="Brake or reverse" {...hold("brake")}><ArrowDown size={24} /></button><button className="drive-key bg-[#245d36]/70" aria-label="Accelerate" {...hold("accelerate")}><ArrowUp size={24} /></button></div>
      </div>}

      {aboutOpen && <div className="absolute inset-0 z-40 flex justify-end bg-black/45 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Driving instructions"><aside className="relative h-full w-full max-w-md bg-[#e5e2d9] p-9 text-[#171a17] md:p-12"><button onClick={() => setAboutOpen(false)} className="absolute right-7 top-7 grid h-10 w-10 place-items-center rounded-full border border-black/20 hover:bg-black hover:text-white" aria-label="Close instructions"><X size={17} /></button><div className="mt-20 text-[9px] font-bold uppercase tracking-[.2em] text-[#df4b2f]">Driver manual / 001</div><h2 className="mt-6 font-display text-6xl leading-[.82] tracking-[-.055em]">Road<br /><em>ready.</em></h2><div className="mt-9 border-t border-black/20 pt-6 text-[10px] uppercase leading-7 tracking-[.12em] text-black/55"><b className="text-black">Keyboard</b><br />W / ↑ — Accelerate<br />S / ↓ — Brake & reverse<br />A D / ← → — Steer<br />Space — Handbrake<br />R — Reset vehicle<br />Escape — Pause</div><button onClick={() => { setAboutOpen(false); setActive(true); }} className="mt-9 flex items-center gap-2 text-[9px] font-bold uppercase tracking-[.18em]"><RotateCcw size={14} /> Return to road</button><div className="absolute bottom-9 text-[9px] leading-5 text-black/40">City model: <a className="underline" href="https://sketchfab.com/99.Miles" target="_blank" rel="noreferrer">99.Miles</a><br />LPRV Rover: <a className="underline" href="https://sketchfab.com/abhayexe" target="_blank" rel="noreferrer">abhayexe</a> · CC BY 4.0</div></aside></div>}
    </main>
  );
}
