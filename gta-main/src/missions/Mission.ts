import type { ActiveMissionState, MissionDef, MissionObjective } from '../types';

export class MissionInstance {
  public readonly def: MissionDef;
  public state: ActiveMissionState;

  constructor(def: MissionDef, saved?: ActiveMissionState) {
    this.def = def;
    this.state = saved
      ? { ...saved, visitedLandmarks: [...saved.visitedLandmarks] }
      : {
          missionId: def.id,
          objectiveIndex: 0,
          progress: 0,
          visitedLandmarks: [],
          carryingParcel: false,
          passengerOnBoard: false,
          elapsedSec: 0,
        };
  }

  public get currentObjective(): MissionObjective {
    return this.def.objectives[Math.min(this.state.objectiveIndex, this.def.objectives.length - 1)];
  }

  public advanceObjective(): boolean {
    this.state.objectiveIndex += 1;
    this.state.progress = 0;
    return this.state.objectiveIndex >= this.def.objectives.length;
  }
}
