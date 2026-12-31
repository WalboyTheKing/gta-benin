import type { ActiveMissionState, MissionDef, MissionObjective } from '../types';
import { ALL_MISSIONS, CHAPTER_1_MISSIONS, CHAPTER_2_MISSIONS, CHAPTER_3_MISSIONS, CHAPTER_4_MISSIONS } from './MissionData';
import { MissionInstance } from './Mission';
import { KANDI_LANDMARKS } from '../world/KandiData';

export class MissionManager {
  public completedIds: Set<string> = new Set();
  public active: MissionInstance | null = null;
  public unlockedActivities: Set<string> = new Set();

  public getAll(): MissionDef[] {
    return ALL_MISSIONS;
  }

  public getAvailable(reputation: number): MissionDef[] {
    return ALL_MISSIONS.filter(
      (m) => !this.completedIds.has(m.id) && (m.requiredReputation ?? 0) <= reputation
    );
  }

  public getNextMission(reputation: number): MissionDef | null {
    const avail = this.getAvailable(reputation);
    return avail.length ? avail[0] : null;
  }

  public isChapterComplete(): boolean {
    return CHAPTER_1_MISSIONS.every((m) => this.completedIds.has(m.id));
  }

  public isChapter2Complete(): boolean {
    return CHAPTER_2_MISSIONS.every((m) => this.completedIds.has(m.id));
  }

  public isChapter3Complete(): boolean {
    return CHAPTER_3_MISSIONS.every((m) => this.completedIds.has(m.id));
  }

  public isChapter4Complete(): boolean {
    return CHAPTER_4_MISSIONS.every((m) => this.completedIds.has(m.id));
  }

  public startMission(id: string): MissionDef | null {
    const def = ALL_MISSIONS.find((m) => m.id === id);
    if (!def || this.completedIds.has(id)) return null;
    this.active = new MissionInstance(def);
    return def;
  }

  public restore(completedIds: string[], activeState: ActiveMissionState | null, unlocked: string[]): void {
    this.completedIds = new Set(completedIds);
    this.unlockedActivities = new Set(unlocked);
    if (activeState) {
      const def = ALL_MISSIONS.find((m) => m.id === activeState.missionId);
      this.active = def ? new MissionInstance(def, activeState) : null;
    } else {
      this.active = null;
    }
  }

  public getTargetPosition(): { x: number; z: number; showParcel: boolean; npcId?: string } | null {
    if (!this.active) return null;
    const obj: MissionObjective = this.active.currentObjective;
    if (obj.type === 'visit_all' && obj.landmarkIds) {
      const nextId = obj.landmarkIds.find((id) => !this.active!.state.visitedLandmarks.includes(id));
      const lm = KANDI_LANDMARKS.find((l) => l.id === nextId);
      if (lm) return { x: lm.x, z: lm.z, showParcel: false };
    }
    if (typeof obj.targetX === 'number' && typeof obj.targetZ === 'number') {
      return {
        x: obj.targetX,
        z: obj.targetZ,
        showParcel: obj.type === 'collect',
        npcId: obj.npcId,
      };
    }
    return null;
  }

  public completeActive(): MissionDef | null {
    if (!this.active) return null;
    const def = this.active.def;
    this.completedIds.add(def.id);
    if (def.unlocksActivity) {
      this.unlockedActivities.add(def.unlocksActivity);
    }
    this.active = null;
    return def;
  }

  public failActive(): MissionDef | null {
    if (!this.active) return null;
    const def = this.active.def;
    this.active = null;
    return def;
  }
}
