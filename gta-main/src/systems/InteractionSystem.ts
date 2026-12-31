import type { InteractionPrompt } from '../types';
import type { NPC } from '../ai/NPC';
import type { Vehicle } from '../vehicles/Vehicle';
import { KANDI_LANDMARKS } from '../world/KandiData';

export interface InteractionTarget {
  prompt: InteractionPrompt;
  execute: () => void;
}

export function findNearestVehicle(vehicles: Vehicle[], x: number, z: number, maxDist = 4.4): Vehicle | null {
  let best: Vehicle | null = null;
  let bestD = maxDist;
  for (const v of vehicles) {
    if (!v.mesh.visible) continue;
    const d = Math.hypot(v.pos.x - x, v.pos.z - z);
    if (d < bestD) {
      bestD = d;
      best = v;
    }
  }
  return best;
}

export function findNearestInteractiveLandmark(x: number, z: number): { id: string; name: string; category: string } | null {
  for (const lm of KANDI_LANDMARKS) {
    if (lm.category === 'shop' || lm.category === 'fuel' || lm.category === 'garage' || lm.category === 'market') {
      if (Math.hypot(lm.x - x, lm.z - z) < lm.radius * 0.92) {
        return lm;
      }
    }
  }
  return null;
}

export function formatNpcPrompt(npc: NPC, isQuestTarget: boolean): InteractionPrompt {
  return {
    key: 'E',
    label: isQuestTarget ? `Parler à ${npc.name} (Mission)` : `Parler à ${npc.name}`,
    sublabel: npc.role,
    kind: isQuestTarget ? 'mission' : 'npc',
  };
}
