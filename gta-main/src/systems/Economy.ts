import type { ShopItem } from '../types';

export const SHOP_CATALOG: ShopItem[] = [
  // Food & Drinks (healing items)
  {
    id: 'igname_pilee',
    name: 'Igname pilée & sauce',
    category: 'food',
    price: 1000,
    description: 'Plat typique du nord du Bénin. Restaure 45 points de santé.',
    healAmount: 45,
  },
  {
    id: 'riz_gras',
    name: 'Riz gras au poulet',
    category: 'food',
    price: 1200,
    description: 'Repas chaud du maquis. Restaure 55 points de santé.',
    healAmount: 55,
  },
  {
    id: 'bissap',
    name: 'Jus de bissap frais',
    category: 'food',
    price: 400,
    description: 'Boisson fraîche locale. Restaure 20 points de santé et l’énergie.',
    healAmount: 20,
  },
  {
    id: 'eau',
    name: 'Bouteille d’eau minérale',
    category: 'food',
    price: 300,
    description: 'Indispensable sous le soleil de l’Alibori (+15 santé).',
    healAmount: 15,
  },

  // Outfits
  {
    id: 'outfit_market',
    name: 'Boubou de Kandi',
    category: 'outfit',
    price: 8500,
    description: 'Tenue traditionnelle élégante avec bonnet assorti.',
    outfitId: 'market',
  },
  {
    id: 'outfit_driver',
    name: 'Veste de conducteur',
    category: 'outfit',
    price: 11000,
    description: 'Veste renforcée pour les longs trajets sur la RNIE 2.',
    outfitId: 'driver',
  },

  // Vehicles
  {
    id: 'veh_taxi',
    name: 'Taxi de Kandi',
    category: 'vehicle',
    price: 35000,
    description: 'Berline jaune et verte rapide et robuste pour la ville.',
    vehicleType: 'taxi',
  },
  {
    id: 'veh_car',
    name: 'Voiture personnelle',
    category: 'vehicle',
    price: 55000,
    description: 'Berline confortable à grande vitesse pour la RNIE 2.',
    vehicleType: 'car',
  },
  {
    id: 'veh_pickup',
    name: 'Camionnette',
    category: 'vehicle',
    price: 75000,
    description: 'Idéale pour les pistes latéritiques et les livraisons lourdes.',
    vehicleType: 'pickup',
  },
  {
    id: 'veh_utility',
    name: 'Véhicule utilitaire',
    category: 'vehicle',
    price: 95000,
    description: 'Grand fourgon blanc pour le transport de marchandises.',
    vehicleType: 'utility',
  },

  // Vehicle Upgrades (Phase 3)
  {
    id: 'upgrade_engine',
    name: 'Préparation moteur (+16%)',
    category: 'upgrade',
    price: 22000,
    description: 'Améliore l’accélération et la vitesse de pointe sur la RNIE 2.',
    upgradeKey: 'engine',
  },
  {
    id: 'upgrade_suspension',
    name: 'Suspensions pistes Alibori',
    category: 'upgrade',
    price: 18000,
    description: 'Meilleure tenue de route et freinage sur les pistes en latérite.',
    upgradeKey: 'suspension',
  },
];

export class Economy {
  public money = 8000; // starting FCFA
  public reputation = 0;

  public canAfford(price: number): boolean {
    return this.money >= price;
  }

  public spend(price: number): boolean {
    if (this.money < price) return false;
    this.money -= price;
    return true;
  }

  public earn(amount: number): void {
    this.money += Math.max(0, Math.round(amount));
  }

  public addReputation(points: number): void {
    this.reputation += Math.max(0, Math.round(points));
  }
}

export function formatFCFA(amount: number): string {
  return `${Math.round(amount).toLocaleString('fr-FR')} FCFA`;
}
