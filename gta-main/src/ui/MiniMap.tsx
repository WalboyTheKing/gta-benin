import { useEffect, useRef } from 'react';
import type { MiniMapEntity } from '../types';
import { KANDI_ROADS } from '../world/KandiData';

interface MiniMapProps {
  playerX: number;
  playerZ: number;
  playerYaw: number;
  entities: MiniMapEntity[];
  size?: number;
  range?: number;
  fullMode?: boolean;
}

export function MiniMap({
  playerX,
  playerZ,
  playerYaw,
  entities,
  size = 152,
  range = 105,
  fullMode = false,
}: MiniMapProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const cx = w / 2;
    const cy = h / 2;
    const scale = w / (range * 2);

    const centerX = fullMode ? 0 : playerX;
    const centerZ = fullMode ? 190 : playerZ;

    // Background laterite/savanna map tint
    ctx.fillStyle = '#1b1d1b';
    ctx.fillRect(0, 0, w, h);

    // Draw city ground area
    const toScreen = (wx: number, wz: number) => ({
      x: cx + (wx - centerX) * scale,
      y: cy - (wz - centerZ) * scale, // +Z north (up)
    });

    const tl = toScreen(-160, 160);
    const br = toScreen(160, -160);
    ctx.fillStyle = '#2d2822';
    ctx.fillRect(tl.x, tl.y, br.x - tl.x, br.y - tl.y);

    // Draw Angaradébou village ground area (Phase 3 north expansion)
    const atl = toScreen(-50, 428);
    const abr = toScreen(50, 336);
    ctx.fillStyle = '#332920';
    ctx.fillRect(atl.x, atl.y, abr.x - atl.x, abr.y - atl.y);

    // Draw Guéné transit apron (Phase 4 RNIE 2 extension)
    const gtl = toScreen(-40, 556);
    const gbr = toScreen(40, 486);
    ctx.fillStyle = '#342c22';
    ctx.fillRect(gtl.x, gtl.y, gbr.x - gtl.x, gbr.y - gtl.y);

    // Draw roads
    for (const r of KANDI_ROADS) {
      const p1 = toScreen(r.x1, r.z1);
      const p2 = toScreen(r.x2, r.z2);
      ctx.strokeStyle = r.paved ? '#666b70' : '#7b5840';
      ctx.lineWidth = Math.max(2, r.width * scale);
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
    }

    // Roundabout
    const rb = toScreen(0, 0);
    ctx.fillStyle = '#666b70';
    ctx.beginPath();
    ctx.arc(rb.x, rb.y, 16 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2e5938';
    ctx.beginPath();
    ctx.arc(rb.x, rb.y, 7 * scale, 0, Math.PI * 2);
    ctx.fill();

    // Entities
    for (const e of entities) {
      const p = toScreen(e.x, e.z);
      if (p.x < -12 || p.x > w + 12 || p.y < -12 || p.y > h + 12) continue;
      if (e.kind === 'objective') {
        ctx.fillStyle = '#fcd116';
        ctx.beginPath();
        ctx.arc(p.x, p.y, fullMode ? 7 : 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#111';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      } else if (e.kind === 'quest') {
        ctx.fillStyle = '#e5a93b';
        ctx.fillRect(p.x - 3, p.y - 3, 6, 6);
      } else if (e.kind === 'vehicle') {
        ctx.fillStyle = '#d1d5db';
        ctx.fillRect(p.x - 2.5, p.y - 2.5, 5, 5);
      } else if (e.kind === 'traffic') {
        ctx.fillStyle = '#9ca3af';
        ctx.fillRect(p.x - 1.5, p.y - 1.5, 3, 3);
      } else if (e.kind === 'landmark' || e.kind === 'shop') {
        ctx.fillStyle = e.kind === 'shop' ? '#22c55e' : '#38bdf8';
        ctx.beginPath();
        ctx.arc(p.x, p.y, fullMode ? 4.5 : 3, 0, Math.PI * 2);
        ctx.fill();
        if (fullMode && e.label) {
          ctx.fillStyle = '#f4f1ea';
          ctx.font = '600 11px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(e.label, p.x, p.y - 8);
        }
      } else {
        ctx.fillStyle = '#8d99ae';
        ctx.beginPath();
        ctx.arc(p.x, p.y, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Player directional chevron
    const pp = toScreen(playerX, playerZ);
    ctx.save();
    ctx.translate(pp.x, pp.y);
    ctx.rotate(-playerYaw + Math.PI);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#111315';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -7);
    ctx.lineTo(5.5, 6);
    ctx.lineTo(0, 3);
    ctx.lineTo(-5.5, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Border & N indicator
    ctx.strokeStyle = 'rgba(244,241,234,0.22)';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, w - 2, h - 2);
    ctx.fillStyle = '#fcd116';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('N', w / 2, 13);
  }, [playerX, playerZ, playerYaw, entities, range, fullMode]);

  return (
    <canvas
      ref={canvasRef}
      width={size}
      height={size}
      className="rounded-md block"
      style={{ width: size, height: size }}
    />
  );
}
