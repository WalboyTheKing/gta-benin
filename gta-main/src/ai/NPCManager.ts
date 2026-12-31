import type * as THREE from 'three';
import type { AssetManager } from '../core/AssetManager';
import type { Vehicle } from '../vehicles/Vehicle';
import { NPC, type NPCConfig } from './NPC';
import { PedestrianAI } from './PedestrianAI';

export class NPCManager {
  public readonly npcs: NPC[] = [];
  private readonly byId = new Map<string, NPC>();
  private readonly ai = new PedestrianAI();
  private elapsed = 0;

  constructor(scene: THREE.Scene, assets: AssetManager) {
    const defs: NPCConfig[] = [
      // === Key Mission NPCs ===
      {
        id: 'moussa',
        name: 'Oncle Moussa',
        role: 'Aîné de la famille',
        x: -29,
        z: -28,
        yaw: 0.4,
        shirt: 0xd9a05b,
        pants: 0x3b3026,
        skin: 0x4f301e,
        accent: 0xf4ead5,
        hat: true,
        isQuestNpc: true,
        greetings: ['Bienvenue à la maison, mon fils. Kandi a bien grandi depuis ton départ.'],
      },
      {
        id: 'issa',
        name: 'Issa Bio',
        role: 'Commerçant du Grand Marché',
        x: 34,
        z: -32,
        yaw: -0.6,
        shirt: 0x2a6f97,
        pants: 0x26292c,
        skin: 0x5d3924,
        accent: 0xe5a93b,
        isQuestNpc: true,
        greetings: ['Au Grand Marché, il y a toujours du travail pour quelqu’un de sérieux !'],
      },
      {
        id: 'aissatou',
        name: 'Aïssatou',
        role: 'Épicière',
        x: 21,
        z: -24,
        yaw: 0,
        shirt: 0xb84a39,
        pants: 0x2b3a42,
        skin: 0x623b25,
        accent: 0xfcd116,
        hat: true,
        isQuestNpc: true,
        greetings: ['Merci de passer à la boutique. On a besoin d’un coup de main aujourd’hui.'],
      },
      {
        id: 'ibrahim',
        name: 'Ibrahim S.',
        role: 'Entrepreneur local',
        x: 36,
        z: 32,
        yaw: Math.PI,
        shirt: 0x1b5e3f,
        pants: 0x1f2226,
        skin: 0x4c2d1c,
        accent: 0xe8e2d0,
        isQuestNpc: true,
        greetings: ['Kandi se développe vite. Les livraisons fiables valent de l’or ici.'],
      },
      {
        id: 'client_station',
        name: 'Karimou',
        role: 'Voyageur',
        x: -26,
        z: 30,
        yaw: 1.5,
        shirt: 0x6d597a,
        pants: 0x2d3142,
        skin: 0x5a3622,
        accent: 0xd9d4c7,
        isQuestNpc: true,
        greetings: ['Je dois rejoindre la Gare Routière rapidement, tu peux m’y déposer ?'],
      },
      {
        id: 'infirmiere',
        name: 'Fati',
        role: 'Infirmière',
        x: -102,
        z: 38,
        yaw: 1.2,
        shirt: 0xedece6,
        pants: 0x2b5f4a,
        skin: 0x633d28,
        accent: 0x1b5e3f,
        isQuestNpc: true,
        greetings: ['Le Centre de Santé attend du matériel médical à la gare.'],
      },
      {
        id: 'mecano',
        name: 'Saliou',
        role: 'Mécanicien & Vendeur',
        x: -98,
        z: -26,
        yaw: Math.PI,
        shirt: 0x3b4248,
        pants: 0x23272b,
        skin: 0x4e3120,
        accent: 0xe5a93b,
        hat: true,
        isQuestNpc: true,
        greetings: ['Tu cherches une moto ou une voiture solide pour les pistes de l’Alibori ?'],
      },

      // === Ambient Pedestrians with lightweight sidewalk routines ===
      {
        id: 'ped_1',
        name: 'Passant',
        role: 'Habitant',
        x: 11,
        z: -28,
        shirt: 0x4d7c4f,
        pants: 0x353b3c,
        skin: 0x5c3823,
        accent: 0xe5a93b,
        patrol: [
          { x: 11, z: -22 },
          { x: 11, z: -55 },
        ],
      },
      {
        id: 'ped_2',
        name: 'Passante',
        role: 'Habitante',
        x: -11,
        z: 24,
        shirt: 0xa64d36,
        pants: 0x3a2e28,
        skin: 0x613c26,
        accent: 0xf4ead5,
        hat: true,
        patrol: [
          { x: -11, z: 20 },
          { x: -11, z: 54 },
        ],
      },
      {
        id: 'ped_3',
        name: 'Marchand',
        role: 'Commerçant',
        x: 42,
        z: -42,
        shirt: 0xc2933f,
        pants: 0x2b2e30,
        skin: 0x503220,
        accent: 0x2a5b40,
        patrol: [
          { x: 42, z: -42 },
          { x: 30, z: -42 },
        ],
      },
      {
        id: 'ped_4',
        name: 'Étudiant',
        role: 'Élève',
        x: 92,
        z: -32,
        shirt: 0x6b8f71,
        pants: 0x2a323b,
        skin: 0x573624,
        accent: 0xffffff,
        patrol: [
          { x: 90, z: -28 },
          { x: 108, z: -28 },
        ],
      },
      {
        id: 'ped_5',
        name: 'Chauffeur',
        role: 'Conducteur',
        x: -114,
        z: -38,
        shirt: 0x3c5a78,
        pants: 0x26292d,
        skin: 0x4f311f,
        accent: 0xd9a05b,
        hat: true,
        patrol: [
          { x: -118, z: -38 },
          { x: -100, z: -40 },
        ],
      },
      {
        id: 'ped_6',
        name: 'Habitant',
        role: 'Riverain',
        x: -22,
        z: -10,
        shirt: 0x8f5b3a,
        pants: 0x2f3640,
        skin: 0x5e3a25,
        accent: 0xd8ccb5,
        patrol: [
          { x: -20, z: -10 },
          { x: -46, z: -10 },
        ],
      },
      {
        id: 'ped_7',
        name: 'Habitante',
        role: 'Riveraine',
        x: 22,
        z: 10,
        shirt: 0x2d6a4f,
        pants: 0x3b2f2f,
        skin: 0x643e29,
        accent: 0xfcd116,
        hat: true,
        patrol: [
          { x: 20, z: 10 },
          { x: 52, z: 10 },
        ],
      },
      {
        id: 'ped_8',
        name: 'Vendeuse',
        role: 'Commerçante du marché',
        x: 28,
        z: -36,
        shirt: 0xc26d38,
        pants: 0x332b29,
        skin: 0x613b25,
        accent: 0x2c5d92,
        hat: true,
        patrol: [
          { x: 28, z: -36 },
          { x: 28, z: -48 },
        ],
        greetings: ['Les tomates et les ignames sont toutes fraîches aujourd’hui !'],
      },
      {
        id: 'ped_9',
        name: 'Pompiste',
        role: 'Agent station-service',
        x: -36,
        z: 37,
        shirt: 0x1b5e3f,
        pants: 0x1f2428,
        skin: 0x553421,
        accent: 0xfcd116,
        greetings: ['Bonjour ! Besoin d’essence ou d’une vérification rapide des pneus ?'],
      },
      {
        id: 'ped_10',
        name: 'Enseignante',
        role: 'Institutrice',
        x: 104,
        z: -42,
        shirt: 0x3b6e8c,
        pants: 0x26292e,
        skin: 0x623c26,
        accent: 0xf4ead5,
        hat: true,
        patrol: [
          { x: 100, z: -42 },
          { x: 112, z: -42 },
        ],
        greetings: ['Les élèves apprécient vraiment les nouvelles fournitures scolaires !'],
      },
      {
        id: 'ped_11',
        name: 'Voyageuse',
        role: 'Passagère',
        x: -102,
        z: -42,
        shirt: 0x8f3a2e,
        pants: 0x2e2e36,
        skin: 0x5c3824,
        accent: 0xe5a93b,
        hat: true,
        greetings: ['Le car pour Parakou arrive bientôt, j’espère ne pas le manquer.'],
      },

      // === Phase 3: Active Roundabout Crosswalk Walkers ===
      {
        id: 'cross_north',
        name: 'Piéton',
        role: 'Traversée RNIE 2',
        x: -9.5,
        z: 18.6,
        shirt: 0x2e86ab,
        pants: 0x2a2f35,
        skin: 0x583622,
        accent: 0xf4ead5,
        patrol: [
          { x: -9.5, z: 18.6 },
          { x: 9.5, z: 18.6 },
        ],
      },
      {
        id: 'cross_south',
        name: 'Piétonne',
        role: 'Traversée RNIE 2',
        x: 9.5,
        z: -18.6,
        shirt: 0xc26d38,
        pants: 0x3b2f2f,
        skin: 0x623b25,
        accent: 0xfcd116,
        hat: true,
        patrol: [
          { x: 9.5, z: -18.6 },
          { x: -9.5, z: -18.6 },
        ],
      },

      // === Phase 3: Village d'Angaradébou (RNIE 2 North Expansion) ===
      {
        id: 'boni',
        name: 'Boni S.',
        role: 'Représentant d’Angaradébou',
        x: 13,
        z: 374,
        yaw: -Math.PI * 0.6,
        shirt: 0x1b5e3f,
        pants: 0x2b2d30,
        skin: 0x4d2e1c,
        accent: 0xfcd116,
        hat: true,
        isQuestNpc: true,
        greetings: ['Bienvenue à Angaradébou ! La route vers Malanville passe juste devant notre village.'],
      },
      {
        id: 'mariam',
        name: 'Mariam',
        role: 'Commerçante du Relais',
        x: 18,
        z: 380,
        yaw: Math.PI,
        shirt: 0xa63c2e,
        pants: 0x283640,
        skin: 0x633c26,
        accent: 0xf4ead5,
        hat: true,
        isQuestNpc: true,
        greetings: ['Nos oignons et nos sacs de riz partent vers Kandi et même jusqu’à Cotonou !'],
      },
      {
        id: 'ped_north_1',
        name: 'Cultivateur',
        role: 'Habitant d’Angaradébou',
        x: -12,
        z: 368,
        shirt: 0x6e8544,
        pants: 0x35312a,
        skin: 0x563522,
        accent: 0xd9a05b,
        patrol: [
          { x: -12, z: 362 },
          { x: -12, z: 388 },
        ],
      },
      {
        id: 'ped_north_2',
        name: 'Passante',
        role: 'Habitante d’Angaradébou',
        x: 12,
        z: 392,
        shirt: 0xc2933f,
        pants: 0x2b2e30,
        skin: 0x603a24,
        accent: 0x2a6f97,
        hat: true,
        patrol: [
          { x: 12, z: 394 },
          { x: 30, z: 378 },
        ],
      },

      // === Phase 4: Living Market, Maquis, Garage & Gare Routière NPCs ===
      {
        id: 'vendeur_tissus',
        name: 'Aminata',
        role: 'Tisserande / Pagnes',
        x: 34,
        z: -48,
        yaw: -Math.PI * 0.4,
        shirt: 0xc94f34,
        pants: 0x26323f,
        skin: 0x623b26,
        accent: 0xfcd116,
        hat: true,
        pose: 'working',
        greetings: ['Nos pagnes tissés à la main viennent de tout l’Alibori !'],
      },
      {
        id: 'client_marche_1',
        name: 'Yacoubou',
        role: 'Client du marché',
        x: 24,
        z: -38,
        shirt: 0x3b6e8c,
        pants: 0x24282e,
        skin: 0x563523,
        accent: 0xe8e2d0,
        patrol: [
          { x: 24, z: -38 },
          { x: 38, z: -44 },
          { x: 30, z: -50 },
        ],
      },
      {
        id: 'client_marche_2',
        name: 'Zénabou',
        role: 'Acheteuse',
        x: 44,
        z: -34,
        shirt: 0x6d597a,
        pants: 0x2d282c,
        skin: 0x643e29,
        accent: 0xe5a93b,
        hat: true,
        patrol: [
          { x: 44, z: -34 },
          { x: 26, z: -32 },
        ],
      },
      {
        id: 'maquis_cook',
        name: 'Safi',
        role: 'Gérante du Maquis',
        x: -23.5,
        z: -27.5,
        yaw: 0.4,
        shirt: 0xb85232,
        pants: 0x2a2f35,
        skin: 0x5f3924,
        accent: 0xf4ead5,
        hat: true,
        pose: 'working',
        greetings: ['Entrez au Maquis du Carrefour ! Igname pilée et jus de bissap bien frais.'],
      },
      {
        id: 'garage_apprentice',
        name: 'Oumarou',
        role: 'Apprenti mécanicien',
        x: -112,
        z: -27,
        yaw: 0.9,
        shirt: 0x2f4858,
        pants: 0x1e2226,
        skin: 0x513220,
        accent: 0xe5a93b,
        pose: 'working',
        greetings: ['Je vérifie les freins et la tension des chaînes toute la journée !'],
      },
      {
        id: 'traveler_seated',
        name: 'Boubacar',
        role: 'Voyageur en attente',
        x: -104,
        z: -48,
        yaw: 0.2,
        shirt: 0x4d7c4f,
        pants: 0x2a2d30,
        skin: 0x543421,
        accent: 0xd9a05b,
        hat: true,
        pose: 'sitting',
        greetings: ['J’attends le départ vers Guéné et Malanville sur la RNIE 2.'],
      },
    ];

    for (const def of defs) {
      const npc = new NPC(def, assets);
      scene.add(npc.mesh);
      this.npcs.push(npc);
      this.byId.set(def.id, npc);
    }
  }

  public triggerHornAlert(x: number, z: number): void {
    this.ai.triggerHornAlert(x, z);
  }

  public getById(id: string): NPC | undefined {
    return this.byId.get(id);
  }

  public setActiveQuestNpc(id: string | null): void {
    for (const npc of this.npcs) {
      npc.setQuestHighlight(npc.id === id);
    }
  }

  public findClosest(x: number, z: number, maxDist: number): NPC | null {
    let best: NPC | null = null;
    let bestD = maxDist;
    for (const npc of this.npcs) {
      if (!npc.mesh.visible) continue;
      const d = Math.hypot(npc.pos.x - x, npc.pos.z - z);
      if (d < bestD) {
        bestD = d;
        best = npc;
      }
    }
    return best;
  }

  public update(dt: number, playerX: number, playerZ: number, maxActive: number, vehicles: Vehicle[] = []): void {
    this.elapsed += dt;
    this.ai.updateHornTimer(dt);
    let activeCount = 0;
    for (const npc of this.npcs) {
      const dist = Math.hypot(npc.pos.x - playerX, npc.pos.z - playerZ);
      const isCrosswalker = npc.id.startsWith('cross_');
      const shouldShow = npc.isQuestNpc || (dist < 130 && (isCrosswalker || activeCount < maxActive));
      npc.mesh.visible = shouldShow;
      if (shouldShow) {
        if (!isCrosswalker) activeCount++;
        if (dist < 135) {
          this.ai.updateNPC(npc, dt, playerX, playerZ, this.elapsed, vehicles, this.npcs);
        }
      }
    }
  }
}
