import {
  Camera,
  Cloud,
  CloudRain,
  Compass,
  Map as MapIcon,
  Menu,
  Package,
  ShoppingBag,
  Sun,
} from 'lucide-react';
import type { GameSnapshot, MenuTab } from '../types';
import type { TouchInput } from '../core/Game';
import { formatFCFA } from '../systems/Economy';
import { MiniMap } from './MiniMap';
import { TouchControls } from './TouchControls';

interface HUDProps {
  snap: GameSnapshot;
  onOpenTab: (tab: MenuTab) => void;
  onInteract: () => void;
  onVehicle: () => void;
  onHorn: () => void;
  onCycleCamera: () => void;
  onAdvanceDialogue: () => void;
  onTouchChange: (partial: Partial<TouchInput>) => void;
}

function formatClock(hour: number): string {
  const h = Math.floor(hour) % 24;
  const m = Math.floor((hour % 1) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function HUD({
  snap,
  onOpenTab,
  onInteract,
  onVehicle,
  onHorn,
  onCycleCamera,
  onAdvanceDialogue,
  onTouchChange,
}: HUDProps) {
  const WeatherIcon = snap.weather === 'rain' ? CloudRain : snap.weather === 'cloudy' ? Cloud : Sun;

  return (
    <div className="fixed inset-0 z-10 pointer-events-none">
      {/* === TOP-LEFT: Minimal Health, Money, District === */}
      <div className="absolute top-3 left-3 flex flex-col gap-2 max-w-[270px]">
        <div className="hud-surface rounded-md px-3 py-2 flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-4">
            <span className="font-display font-bold text-lg tracking-wide text-[#e5a93b] tabular-nums">
              {formatFCFA(snap.money)}
            </span>
            <span className="text-xs text-[#f4f1ea]/70 tabular-nums">
              Rép. {snap.reputation}
            </span>
          </div>

          {/* Health & Stamina bars */}
          <div className="flex items-center gap-2">
            <div className="flex-1 h-1.5 bg-white/10 rounded-sm overflow-hidden">
              <div
                className="h-full bg-[#22c55e] transition-all duration-150"
                style={{ width: `${snap.health}%` }}
              />
            </div>
            <div className="w-16 h-1.5 bg-white/10 rounded-sm overflow-hidden">
              <div
                className="h-full bg-[#e5a93b] transition-all duration-150"
                style={{ width: `${snap.stamina}%` }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between text-[11px] text-[#f4f1ea]/75">
            <span className="truncate">{snap.districtName}</span>
            <span className="flex items-center gap-1 tabular-nums shrink-0 ml-2">
              <WeatherIcon className="w-3 h-3 text-[#e5a93b]" />
              {formatClock(snap.timeOfDay)}
            </span>
          </div>
        </div>

        {/* Active Mission Objective */}
        {snap.activeMission && (
          <div className="hud-surface rounded-md px-3 py-2">
            <div className="flex items-center justify-between text-[11px] text-[#e5a93b] font-semibold">
              <span>Mission {snap.activeMission.def.number}</span>
              {snap.activeMission.timeLeftSec !== null && (
                <span className="tabular-nums text-[#f87171]">
                  {snap.activeMission.timeLeftSec}s
                </span>
              )}
              {snap.activeMission.distanceM !== null && (
                <span className="tabular-nums text-[#f4f1ea]/75">
                  {snap.activeMission.distanceM} m
                </span>
              )}
            </div>
            <div className="text-xs font-medium text-[#f4f1ea] mt-0.5 leading-snug">
              {snap.activeMission.objective.label}
              {snap.activeMission.targetCount > 1
                ? ` (${snap.activeMission.progress}/${snap.activeMission.targetCount})`
                : ''}
            </div>
          </div>
        )}
      </div>

      {/* === TOP-RIGHT: Quick Menu Icons (compact, single row) === */}
      <div className="absolute top-3 right-3 flex items-center gap-1.5 pointer-events-auto">
        <button
          onClick={() => onOpenTab('map')}
          title="Carte (M)"
          className="hud-surface hover:bg-[#1e2228] w-9 h-9 rounded-md flex items-center justify-center text-[#f4f1ea] transition-colors cursor-pointer"
        >
          <MapIcon className="w-4 h-4" />
        </button>
        <button
          onClick={() => onOpenTab('missions')}
          title="Missions (Tab)"
          className="hud-surface hover:bg-[#1e2228] w-9 h-9 rounded-md flex items-center justify-center text-[#f4f1ea] transition-colors cursor-pointer"
        >
          <Compass className="w-4 h-4" />
        </button>
        <button
          onClick={() => onOpenTab('inventory')}
          title="Inventaire (I)"
          className="hud-surface hover:bg-[#1e2228] w-9 h-9 rounded-md flex items-center justify-center text-[#f4f1ea] transition-colors cursor-pointer"
        >
          <Package className="w-4 h-4" />
        </button>
        <button
          onClick={() => onOpenTab('shop')}
          title="Boutique"
          className="hud-surface hover:bg-[#1e2228] w-9 h-9 rounded-md flex items-center justify-center text-[#f4f1ea] transition-colors cursor-pointer"
        >
          <ShoppingBag className="w-4 h-4" />
        </button>
        <button
          onClick={onCycleCamera}
          title="Caméra (C)"
          className="hud-surface hover:bg-[#1e2228] w-9 h-9 rounded-md flex items-center justify-center text-[#f4f1ea] transition-colors cursor-pointer"
        >
          <Camera className="w-4 h-4" />
        </button>
        <button
          onClick={() => onOpenTab('pause')}
          title="Menu (Échap)"
          className="hud-surface hover:bg-[#1e2228] w-9 h-9 rounded-md flex items-center justify-center text-[#f4f1ea] transition-colors cursor-pointer"
        >
          <Menu className="w-4 h-4" />
        </button>
      </div>

      {/* === Notifications (quiet top-center toast stack) === */}
      {snap.notifications.length > 0 && !snap.dialogue && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1.5 max-w-[360px]">
          {snap.notifications.map((n) => (
            <div
              key={n.id}
              className="hud-surface rounded-md px-3.5 py-1.5 text-xs font-medium text-center"
              style={{
                color:
                  n.tone === 'reward'
                    ? '#fcd116'
                    : n.tone === 'warning'
                      ? '#fca5a5'
                      : '#f4f1ea',
              }}
            >
              {n.text}
            </div>
          ))}
        </div>
      )}

      {/* === Mission Start / Complete Banner === */}
      {snap.missionBanner && !snap.dialogue && (
        <div className="absolute top-24 left-1/2 -translate-x-1/2 hud-surface-strong rounded-md px-6 py-3 text-center max-w-md">
          <div
            className="font-display font-bold text-2xl tracking-wide"
            style={{
              color:
                snap.missionBanner.tone === 'complete'
                  ? '#4ade80'
                  : snap.missionBanner.tone === 'fail'
                    ? '#f87171'
                    : '#e5a93b',
            }}
          >
            {snap.missionBanner.title}
          </div>
          <div className="text-xs text-[#f4f1ea]/82 mt-0.5">{snap.missionBanner.subtitle}</div>
          {snap.missionBanner.reward && (
            <div className="text-sm font-semibold text-[#fcd116] mt-1 tabular-nums">
              {snap.missionBanner.reward}
            </div>
          )}
        </div>
      )}

      {/* === BOTTOM-LEFT: MiniMap or Interior Card (desktop) === */}
      {!snap.settings.touchControls && (
        snap.currentInterior ? (
          <div className="absolute bottom-3 left-3 hud-surface rounded-md px-3.5 py-2.5 max-w-[200px]">
            <div className="text-[11px] font-semibold text-[#e5a93b]">Intérieur</div>
            <div className="text-xs font-medium text-[#f4f1ea] mt-0.5 leading-snug">
              {snap.interiorName?.split(' — ')[0] ?? 'Bâtiment'}
            </div>
            <div className="text-[10px] text-[#f4f1ea]/60 mt-1">Approchez la porte · E : Sortir</div>
          </div>
        ) : (
          <div className="absolute bottom-3 left-3 hud-surface p-1 rounded-md">
            <MiniMap
              playerX={snap.playerX}
              playerZ={snap.playerZ}
              playerYaw={snap.playerYaw}
              entities={snap.mapEntities}
              size={146}
              range={95}
            />
          </div>
        )
      )}

      {/* === BOTTOM-RIGHT: Vehicle Speedometer === */}
      {snap.inVehicle && !snap.settings.touchControls && (
        <div className="absolute bottom-3 right-3 hud-surface rounded-md px-4 py-2.5 text-right min-w-[148px]">
          <div className="text-[11px] text-[#f4f1ea]/70 truncate">{snap.vehicleName}</div>
          <div className="flex items-baseline justify-end gap-1.5 mt-0.5">
            <span className="font-display font-bold text-4xl leading-none text-[#f4f1ea] tabular-nums">
              {snap.speedKmh}
            </span>
            <span className="text-xs text-[#e5a93b] font-medium">km/h</span>
          </div>
          <div className="flex items-center justify-end gap-2 mt-1.5">
            <span className="text-[11px] text-[#f4f1ea]/65 tabular-nums">État {snap.vehicleHealth}%</span>
            <div className="w-12 h-1 bg-white/10 rounded-sm overflow-hidden">
              <div
                className="h-full"
                style={{
                  width: `${snap.vehicleHealth}%`,
                  backgroundColor: snap.vehicleHealth > 50 ? '#22c55e' : '#f59e0b',
                }}
              />
            </div>
          </div>
          <div className="text-[10px] text-[#f4f1ea]/55 mt-1">H : Klaxon · F : Descendre</div>
        </div>
      )}

      {/* === Context-Sensitive Interaction Prompt === */}
      {snap.prompt && !snap.dialogue && !snap.settings.touchControls && (
        <div className="absolute bottom-14 left-1/2 -translate-x-1/2 hud-surface rounded-md px-4 py-2 flex items-center gap-3 pointer-events-auto cursor-pointer" onClick={snap.prompt.key === 'F' ? onVehicle : onInteract}>
          <span className="w-6 h-6 rounded bg-[#e5a93b] text-[#111315] font-bold text-xs flex items-center justify-center shrink-0">
            {snap.prompt.key}
          </span>
          <div className="text-xs leading-tight">
            <div className="font-semibold text-[#f4f1ea] whitespace-nowrap">{snap.prompt.label}</div>
            {snap.prompt.sublabel && (
              <div className="text-[#f4f1ea]/65 text-[11px]">{snap.prompt.sublabel}</div>
            )}
          </div>
        </div>
      )}

      {/* === Compact Control Hint Strip (desktop only) === */}
      {!snap.settings.touchControls && !snap.dialogue && (
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 hud-surface rounded-md px-3 py-1 text-[11px] text-[#f4f1ea]/70 whitespace-nowrap">
          ZQSD/WASD · Espace Saut · Shift Course · X Accroupi · E Interagir · F Véhicule · C Vue
        </div>
      )}

      {/* === NPC Dialogue Box === */}
      {snap.dialogue && (
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 w-[min(640px,92vw)] hud-surface-strong rounded-md p-4 pointer-events-auto">
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <div>
              <span className="font-display font-bold text-xl text-[#e5a93b]">
                {snap.dialogue.speaker}
              </span>
              <span className="text-xs text-[#f4f1ea]/65 ml-2">{snap.dialogue.role}</span>
            </div>
            <span className="text-xs text-[#f4f1ea]/55 tabular-nums">
              {snap.dialogue.lineIndex + 1}/{snap.dialogue.totalLines}
            </span>
          </div>
          <p className="text-sm text-[#f4f1ea] leading-relaxed">{snap.dialogue.text}</p>
          <div className="flex justify-end mt-3">
            <button
              onClick={onAdvanceDialogue}
              className="px-4 py-1.5 rounded bg-[#e5a93b] hover:bg-[#efb951] text-[#111315] font-semibold text-xs cursor-pointer transition-colors"
            >
              {snap.dialogue.lineIndex + 1 < snap.dialogue.totalLines ? 'Suivant (E)' : 'Terminer (E)'}
            </button>
          </div>
        </div>
      )}

      {/* === Touch Controls (Mobile / Android) === */}
      {snap.settings.touchControls && !snap.dialogue && (
        <TouchControls
          inVehicle={snap.inVehicle}
          onChange={onTouchChange}
          onInteract={onInteract}
          onVehicle={onVehicle}
          onHorn={onHorn}
        />
      )}
    </div>
  );
}
