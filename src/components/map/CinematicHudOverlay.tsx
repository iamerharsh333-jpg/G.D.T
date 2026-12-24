import React from 'react';
import {
  Sun,
  Sunset,
  Moon,
  Sparkles,
  Wind,
  Building2,
  Navigation,
  HeartPulse,
  GraduationCap,
  Trees,
  Droplets,
  Eye,
  EyeOff,
} from 'lucide-react';
import envData from '../../data/environmentalIndicators.json';
import { BuildingData, CameraPresetKey, InfrastructurePoint, MapCameraState, RoadData, TimeOfDay } from '../../types';

interface CinematicHudOverlayProps {
  buildings: BuildingData[];
  roads: RoadData[];
  infrastructure: InfrastructurePoint[];
  cameraState: MapCameraState;
  timeOfDay: TimeOfDay;
  onSelectTimeOfDay?: (tod: TimeOfDay) => void;
  onFlyToPreset?: (presetKey: CameraPresetKey) => void;
  showHud: boolean;
  onToggleHud: () => void;
}

const TIME_MODES: { id: TimeOfDay; label: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'day', label: 'Day', icon: Sun },
  { id: 'noon', label: 'Noon', icon: Sparkles },
  { id: 'dusk', label: 'Dusk', icon: Sunset },
  { id: 'night', label: 'Night', icon: Moon },
];

export const CinematicHudOverlay: React.FC<CinematicHudOverlayProps> = ({
  buildings,
  roads,
  infrastructure,
  cameraState,
  timeOfDay,
  onSelectTimeOfDay,
  onFlyToPreset,
  showHud,
  onToggleHud,
}) => {
  const totalRoadKm = Math.round(roads.reduce((acc, r) => acc + (r.lengthKm || 0), 0) * 10) / 10;
  const healthcareCount = infrastructure.filter((i) => i.category === 'Healthcare Facility').length;
  const educationCount = infrastructure.filter((i) => i.category === 'Educational Institution').length;
  const parksCount = infrastructure.filter((i) => i.category === 'Parks & Greenery').length;
  const waterCount = infrastructure.filter((i) => i.category === 'Water Body & Drainage').length;

  return (
    <>
      {/* Subtle radial edge vignette for cinematic depth */}
      <div
        className="pointer-events-none absolute inset-0 z-10"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(10,13,20,0) 52%, rgba(6,9,17,0.68) 100%)',
        }}
      />

      {/* Top-center floating glass IOC bar */}
      <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 sm:gap-3 px-3 py-1.5 rounded-xl bg-[#070b14]/75 backdrop-blur-md border border-cyan-500/25 shadow-2xl">
        <div className="hidden md:flex items-center gap-4 pr-3 border-r border-slate-700/70 text-[11px] font-mono">
          <div className="flex items-center gap-1.5">
            <Building2 className="w-3.5 h-3.5 text-cyan-400" />
            <span className="text-slate-400">Buildings</span>
            <span className="text-white font-semibold">{buildings.length.toLocaleString()}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Navigation className="w-3.5 h-3.5 text-amber-400" />
            <span className="text-slate-400">Corridors</span>
            <span className="text-white font-semibold">{roads.length.toLocaleString()}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-slate-400">Length</span>
            <span className="text-emerald-300 font-semibold">{totalRoadKm} km</span>
          </div>
        </div>

        {/* Quick View Switcher (Aerial | Street | Towers) */}
        {onFlyToPreset && (
          <div className="hidden sm:flex items-center gap-1 pr-2 border-r border-slate-700/70">
            <button
              onClick={() => onFlyToPreset('cybercity')}
              className="px-2 py-1 rounded-lg text-[11px] font-mono text-slate-300 hover:text-cyan-300 hover:bg-slate-800/70 transition"
              title="Aerial Cyber City View"
            >
              Aerial
            </button>
            <button
              onClick={() => onFlyToPreset('street-cybercity')}
              className="px-2 py-1 rounded-lg text-[11px] font-mono text-amber-300 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 transition"
              title="Street-Level Boulevard View (18m)"
            >
              Street
            </button>
            <button
              onClick={() => onFlyToPreset('building-hero')}
              className="px-2 py-1 rounded-lg text-[11px] font-mono text-cyan-300 bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 transition"
              title="3D Towers Architectural Close-up (135m)"
            >
              Towers
            </button>
          </div>
        )}

        {/* Time-of-Day Lighting Selector */}
        {onSelectTimeOfDay && (
          <div className="flex items-center gap-1">
            {TIME_MODES.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => onSelectTimeOfDay(id)}
                className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-mono transition ${
                  timeOfDay === id
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-400/50 shadow-[0_0_12px_rgba(34,211,238,0.2)]'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 border border-transparent'
                }`}
              >
                <Icon className="w-3 h-3" />
                <span>{label}</span>
              </button>
            ))}
          </div>
        )}

        <button
          onClick={onToggleHud}
          title={showHud ? 'Hide IOC Overlay' : 'Show IOC Overlay'}
          className="ml-1 flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-mono bg-slate-800/70 hover:bg-slate-700/70 text-slate-300 border border-slate-700/80 transition"
        >
          {showHud ? <EyeOff className="w-3 h-3 text-cyan-400" /> : <Eye className="w-3 h-3 text-cyan-400" />}
          <span className="hidden sm:inline">HUD</span>
        </button>
      </div>

      {/* Left floating glassmorphic telemetry cards */}
      {showHud && (
        <div className="hidden lg:flex flex-col gap-3 absolute top-16 left-4 z-20 w-64 pointer-events-auto">
          {/* Air & Environment Card */}
          <div className="rounded-xl bg-[#070b14]/70 backdrop-blur-md border border-cyan-500/20 p-3 shadow-2xl space-y-2">
            <div className="flex items-center justify-between border-b border-slate-800/80 pb-1.5">
              <span className="text-[11px] font-mono uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
                <Wind className="w-3.5 h-3.5 text-cyan-400" />
                <span>Air Quality</span>
              </span>
              <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-amber-950/70 text-amber-300 border border-amber-700/40">
                SIMULATED
              </span>
            </div>
            <div className="flex items-baseline justify-between">
              <div>
                <div className="text-2xl font-bold font-mono text-white">
                  {envData.aqiMetrics.cityAverageAQI}
                  <span className="text-[10px] text-slate-400 font-normal ml-1">AQI</span>
                </div>
                <div className="text-[10px] text-amber-300 font-mono">
                  PM2.5: {envData.aqiMetrics.pm25} µg/m³ · NO₂: {envData.aqiMetrics.no2}
                </div>
              </div>
            </div>
          </div>

          {/* Real OSM Infrastructure Matrix */}
          <div className="rounded-xl bg-[#070b14]/70 backdrop-blur-md border border-cyan-500/20 p-3 shadow-2xl space-y-2">
            <div className="flex items-center justify-between border-b border-slate-800/80 pb-1.5">
              <span className="text-[11px] font-mono uppercase tracking-wider text-cyan-300">
                City Assets (OSM)
              </span>
              <span className="text-[9px] font-mono text-emerald-400">VERIFIED</span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-[11px] font-mono">
              <div className="p-2 rounded-lg bg-slate-900/70 border border-slate-800/80 flex items-center justify-between">
                <span className="text-slate-400 flex items-center gap-1">
                  <HeartPulse className="w-3 h-3 text-rose-400" /> Med
                </span>
                <span className="text-white font-semibold">{healthcareCount}</span>
              </div>
              <div className="p-2 rounded-lg bg-slate-900/70 border border-slate-800/80 flex items-center justify-between">
                <span className="text-slate-400 flex items-center gap-1">
                  <GraduationCap className="w-3 h-3 text-indigo-400" /> Edu
                </span>
                <span className="text-white font-semibold">{educationCount}</span>
              </div>
              <div className="p-2 rounded-lg bg-slate-900/70 border border-slate-800/80 flex items-center justify-between">
                <span className="text-slate-400 flex items-center gap-1">
                  <Trees className="w-3 h-3 text-emerald-400" /> Parks
                </span>
                <span className="text-white font-semibold">{parksCount}</span>
              </div>
              <div className="p-2 rounded-lg bg-slate-900/70 border border-slate-800/80 flex items-center justify-between">
                <span className="text-slate-400 flex items-center gap-1">
                  <Droplets className="w-3 h-3 text-sky-400" /> Water
                </span>
                <span className="text-white font-semibold">{waterCount}</span>
              </div>
            </div>
          </div>

          {/* Live Camera Telemetry Pill */}
          <div className="rounded-xl bg-[#070b14]/65 backdrop-blur-md border border-slate-800/80 px-3 py-2 text-[10px] font-mono text-slate-400 flex items-center justify-between">
            <span>ALT {Math.round(cameraState.height)}m</span>
            <span>
              {cameraState.latitude.toFixed(4)}°N, {cameraState.longitude.toFixed(4)}°E
            </span>
          </div>
        </div>
      )}
    </>
  );
};
