import type { OutfitId, VehicleType } from '../types';

export class Inventory {
  public items: Record<string, number> = {
    eau: 2,
    bissap: 1,
  };
  public ownedOutfits: Set<OutfitId> = new Set(['casual']);
  public ownedVehicles: Set<VehicleType> = new Set(['moto']);

  public addItem(id: string, qty = 1): void {
    this.items[id] = (this.items[id] ?? 0) + qty;
  }

  public consumeItem(id: string): boolean {
    if (!this.items[id] || this.items[id] <= 0) return false;
    this.items[id] -= 1;
    if (this.items[id] <= 0) delete this.items[id];
    return true;
  }

  public getSnapshot(): Record<string, number> {
    return { ...this.items };
  }

  public restore(
    items: Record<string, number>,
    outfits: OutfitId[],
    vehicles: VehicleType[]
  ): void {
    this.items = { ...(items || {}) };
    this.ownedOutfits = new Set(outfits?.length ? outfits : ['casual']);
    this.ownedOutfits.add('casual');
    this.ownedVehicles = new Set(vehicles?.length ? vehicles : ['moto']);
    this.ownedVehicles.add('moto');
  }
}
