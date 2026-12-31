import { useRef } from 'react';
import { Car, Hand, ArrowUp, Zap, Volume2 } from 'lucide-react';
import type { TouchInput } from '../core/Game';

interface TouchControlsProps {
  inVehicle: boolean;
  onChange: (partial: Partial<TouchInput>) => void;
  onInteract: () => void;
  onVehicle: () => void;
  onHorn: () => void;
}

export function TouchControls({
  inVehicle,
  onChange,
  onInteract,
  onVehicle,
  onHorn,
}: TouchControlsProps) {
  const padRef = useRef<HTMLDivElement | null>(null);
  const knobRef = useRef<HTMLDivElement | null>(null);
  const activePointer = useRef<number | null>(null);

  const updateStick = (clientX: number, clientY: number) => {
    const pad = padRef.current;
    const knob = knobRef.current;
    if (!pad || !knob) return;
    const rect = pad.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    onChange({
      moveX: dx / maxR,
      moveY: -dy / maxR,
    });
  };

  const resetStick = () => {
    activePointer.current = null;
    if (knobRef.current) knobRef.current.style.transform = 'translate(0px, 0px)';
    onChange({ moveX: 0, moveY: 0 });
  };

  return (
    <div className="fixed inset-x-0 bottom-4 z-20 flex items-end justify-between px-4 pointer-events-none select-none">
      {/* Virtual Joystick */}
      <div
        ref={padRef}
        className="pointer-events-auto relative w-28 h-28 rounded-full hud-surface flex items-center justify-center touch-none"
        onPointerDown={(e) => {
          activePointer.current = e.pointerId;
          e.currentTarget.setPointerCapture(e.pointerId);
          updateStick(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (activePointer.current !== e.pointerId) return;
          updateStick(e.clientX, e.clientY);
        }}
        onPointerUp={resetStick}
        onPointerCancel={resetStick}
      >
        <div
          ref={knobRef}
          className="w-11 h-11 rounded-full bg-[#e5a93b] border-2 border-[#f4f1ea]/80 pointer-events-none"
        />
      </div>

      {/* Action Buttons */}
      <div className="pointer-events-auto grid grid-cols-2 gap-2.5">
        <button
          onClick={onInteract}
          className="w-12 h-12 rounded-full hud-surface text-[#f4f1ea] flex items-center justify-center active:bg-[#e5a93b] active:text-[#111]"
          aria-label="Interagir"
        >
          <Hand className="w-5 h-5" />
        </button>
        <button
          onClick={onVehicle}
          className="w-12 h-12 rounded-full hud-surface text-[#f4f1ea] flex items-center justify-center active:bg-[#e5a93b] active:text-[#111]"
          aria-label="Véhicule"
        >
          <Car className="w-5 h-5" />
        </button>
        <button
          onPointerDown={() => onChange({ sprint: true })}
          onPointerUp={() => onChange({ sprint: false })}
          onPointerCancel={() => onChange({ sprint: false })}
          className="w-12 h-12 rounded-full hud-surface text-[#f4f1ea] flex items-center justify-center active:bg-[#e5a93b] active:text-[#111]"
          aria-label="Sprint"
        >
          <Zap className="w-5 h-5" />
        </button>
        {inVehicle ? (
          <button
            onClick={onHorn}
            className="w-12 h-12 rounded-full hud-surface text-[#f4f1ea] flex items-center justify-center active:bg-[#e5a93b] active:text-[#111]"
            aria-label="Klaxon"
          >
            <Volume2 className="w-5 h-5" />
          </button>
        ) : (
          <button
            onPointerDown={() => onChange({ jump: true })}
            className="w-12 h-12 rounded-full hud-surface text-[#f4f1ea] flex items-center justify-center active:bg-[#e5a93b] active:text-[#111]"
            aria-label="Sauter"
          >
            <ArrowUp className="w-5 h-5" />
          </button>
        )}
      </div>
    </div>
  );
}
