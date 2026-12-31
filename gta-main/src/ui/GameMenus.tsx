import { Check, Save, Volume2, VolumeX, X } from 'lucide-react';
import type {
  GameSettings,
  GameSnapshot,
  MenuTab,
  OutfitId,
  QualityProfile,
  VehicleType,
  WeatherType,
} from '../types';
import {
  ALL_MISSIONS,
  CHAPTER_1_MISSIONS,
  CHAPTER_2_MISSIONS,
  CHAPTER_3_MISSIONS,
  CHAPTER_4_MISSIONS,
  TRADE_GOODS,
} from '../missions/MissionData';
import { formatFCFA, SHOP_CATALOG } from '../systems/Economy';
import { BENIN_COMMUNE_REGISTRY, KANDI_DISTRICTS } from '../world/KandiData';
import { OUTFIT_PALETTES } from '../player/Player';
import { VEHICLE_SPECS } from '../vehicles/Vehicle';
import { MiniMap } from './MiniMap';

interface GameMenusProps {
  snap: GameSnapshot;
  onSelectTab: (tab: MenuTab) => void;
  onResume: () => void;
  onSave: () => void;
  onReturnTitle: () => void;
  onStartMission: (id: string) => void;
  onStartFreeDelivery: () => void;
  onStartPassengerRide: () => void;
  onBuyTradeGood: (id: string) => void;
  onSellTradeGood: (id: string) => void;
  onBuyItem: (id: string) => void;
  onUseItem: (id: string) => void;
  onEquipOutfit: (outfit: OutfitId) => void;
  onSpawnVehicle: (type: VehicleType) => void;
  onUpdateSettings: (partial: Partial<GameSettings>) => void;
  onSetTimePreset: (hour: number) => void;
  onSetWeatherPreset: (w: WeatherType) => void;
}

const TABS: Array<{ id: Exclude<MenuTab, null>; label: string }> = [
  { id: 'pause', label: 'Pause' },
  { id: 'map', label: 'Carte' },
  { id: 'missions', label: 'Missions' },
  { id: 'inventory', label: 'Inventaire' },
  { id: 'shop', label: 'Boutique' },
  { id: 'settings', label: 'Paramètres' },
];

export function GameMenus({
  snap,
  onSelectTab,
  onResume,
  onSave,
  onReturnTitle,
  onStartMission,
  onStartFreeDelivery,
  onStartPassengerRide,
  onBuyTradeGood,
  onSellTradeGood,
  onBuyItem,
  onUseItem,
  onEquipOutfit,
  onSpawnVehicle,
  onUpdateSettings,
  onSetTimePreset,
  onSetWeatherPreset,
}: GameMenusProps) {
  if (!snap.menuTab) return null;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-black/55">
      <div className="hud-surface-strong rounded-lg w-full max-w-4xl max-h-[88vh] flex flex-col overflow-hidden">
        {/* Header & Tab Strip */}
        <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-white/10">
          <div className="flex items-center gap-4 overflow-x-auto">
            <span className="font-display font-bold text-xl tracking-wide text-[#e5a93b] whitespace-nowrap">
              BENINLIFE
            </span>
            <nav className="flex items-center gap-1">
              {TABS.map((t) => (
                <button
                  key={t.id}
                  onClick={() => onSelectTab(t.id)}
                  className={`px-3 py-1.5 rounded text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    snap.menuTab === t.id
                      ? 'bg-[#f4f1ea] text-[#111315]'
                      : 'text-[#f4f1ea]/75 hover:text-[#f4f1ea] hover:bg-white/5'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </nav>
          </div>
          <button
            onClick={onResume}
            className="w-8 h-8 rounded flex items-center justify-center text-[#f4f1ea]/75 hover:text-[#f4f1ea] hover:bg-white/10 cursor-pointer shrink-0"
            aria-label="Fermer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto game-scroll flex-1">
          {/* === PAUSE === */}
          {snap.menuTab === 'pause' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h2 className="font-display font-bold text-3xl text-[#f4f1ea]">Jeu en pause</h2>
                <p className="text-sm text-[#f4f1ea]/70 mt-1">
                  Jour {snap.dayCount} · {snap.districtName} · {formatFCFA(snap.money)}
                </p>

                <div className="flex flex-col gap-2.5 mt-6 max-w-xs">
                  <button
                    onClick={onResume}
                    className="px-4 py-2.5 rounded-md bg-[#e5a93b] hover:bg-[#efb951] text-[#111315] font-semibold text-sm cursor-pointer transition-colors"
                  >
                    Reprendre la partie
                  </button>
                  <button
                    onClick={onSave}
                    className="px-4 py-2.5 rounded-md bg-white/10 hover:bg-white/15 text-[#f4f1ea] font-medium text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors"
                  >
                    <Save className="w-4 h-4" />
                    Sauvegarder maintenant
                  </button>
                  <button
                    onClick={onReturnTitle}
                    className="px-4 py-2.5 rounded-md bg-white/5 hover:bg-white/10 text-[#f4f1ea]/80 font-medium text-sm cursor-pointer transition-colors"
                  >
                    Retour à l’écran titre
                  </button>
                </div>
              </div>

              <div className="border-t md:border-t-0 md:border-l border-white/10 pt-4 md:pt-0 md:pl-6">
                <h3 className="text-sm font-semibold text-[#f4f1ea] mb-3">Progression — Kandi</h3>
                <div className="space-y-2.5 text-sm text-[#f4f1ea]/80">
                  <div className="flex justify-between">
                    <span>Missions terminées</span>
                    <span className="tabular-nums font-medium text-[#f4f1ea]">
                      {snap.completedMissionIds.length} / {ALL_MISSIONS.length}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Quartiers découverts</span>
                    <span className="tabular-nums font-medium text-[#4ade80]">
                      {snap.discoveredDistricts.length} / {snap.totalDistricts}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Réputation locale</span>
                    <span className="tabular-nums font-medium text-[#e5a93b]">{snap.reputation}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Livraisons express</span>
                    <span className="tabular-nums font-medium text-[#f4f1ea]">{snap.deliveriesCompleted}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Courses passagers</span>
                    <span className="tabular-nums font-medium text-[#f4f1ea]">{snap.ridesCompleted}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Véhicules possédés</span>
                    <span className="tabular-nums font-medium text-[#f4f1ea]">{snap.ownedVehicles.length}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Tenues possédées</span>
                    <span className="tabular-nums font-medium text-[#f4f1ea]">{snap.ownedOutfits.length}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Améliorations garage</span>
                    <span className="tabular-nums font-medium text-[#f4f1ea]">{snap.vehicleUpgrades.length} / 2</span>
                  </div>
                </div>

                {/* Relations NPC compact summary */}
                <h4 className="text-xs font-semibold text-[#e5a93b] mt-5 mb-2">Relations locales</h4>
                <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-[#f4f1ea]/75">
                  {[
                    ['moussa', 'Oncle Moussa'],
                    ['issa', 'Issa Bio'],
                    ['aissatou', 'Aïssatou'],
                    ['ibrahim', 'Ibrahim S.'],
                    ['infirmiere', 'Fati'],
                    ['boni', 'Boni (Nord)'],
                  ].map(([id, label]) => (
                    <div key={id} className="flex justify-between">
                      <span>{label}</span>
                      <span className="tabular-nums text-[#f4f1ea]">{snap.npcRelations[id] ?? 0}%</span>
                    </div>
                  ))}
                </div>

                <p className="text-xs text-[#f4f1ea]/55 mt-4 leading-relaxed">
                  Commandes : ZQSD / WASD déplacement · Espace saut · Shift course · X accroupi ·
                  E interagir · F véhicule · H klaxon · C caméra · M carte · Tab missions · I inventaire.
                </p>
              </div>
            </div>
          )}

          {/* === CARTE === */}
          {snap.menuTab === 'map' && (
            <div className="grid grid-cols-1 md:grid-cols-[auto_1fr] gap-6 items-start">
              <div className="flex flex-col items-center">
                <MiniMap
                  playerX={snap.playerX}
                  playerZ={snap.playerZ}
                  playerYaw={snap.playerYaw}
                  entities={snap.mapEntities}
                  size={340}
                  range={385}
                  fullMode
                />
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#f4f1ea]/70 mt-2.5">
                  <span>Blanc : Vous</span>
                  <span className="text-[#fcd116]">Jaune : Objectif</span>
                  <span className="text-[#38bdf8]">Bleu : Lieux</span>
                  <span className="text-[#22c55e]">Vert : Boutique</span>
                </div>
              </div>

              <div className="space-y-5">
                <div>
                  <h3 className="font-display font-bold text-2xl text-[#f4f1ea]">
                    Quartiers &amp; corridor nord ({snap.discoveredDistricts.length}/{snap.totalDistricts})
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
                    {KANDI_DISTRICTS.map((d) => {
                      const found = snap.discoveredDistricts.includes(d.id);
                      const dRep = snap.districtReputation[d.id] ?? 0;
                      return (
                        <div key={d.id} className="py-1.5 border-b border-white/10">
                          <div className="flex items-center justify-between gap-2">
                            <span className={`text-xs font-semibold ${found ? 'text-[#f4f1ea]' : 'text-[#f4f1ea]/50'}`}>
                              {d.name}
                            </span>
                            <span className="flex items-center gap-1.5 shrink-0">
                              {dRep > 0 && <span className="text-[10px] tabular-nums text-[#e5a93b]">+{dRep}</span>}
                              {found && <Check className="w-3 h-3 text-[#4ade80]" />}
                            </span>
                          </div>
                          <div className="text-[11px] text-[#f4f1ea]/60">{d.description}</div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <h4 className="text-xs font-semibold text-[#e5a93b] mb-2">
                    Extension prévue — Communes du Bénin
                  </h4>
                  <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-[#f4f1ea]/68">
                    {BENIN_COMMUNE_REGISTRY.map((c) => (
                      <span
                        key={c.name}
                        className={c.status === 'playable' ? 'text-[#4ade80] font-semibold' : ''}
                      >
                        {c.name} ({c.department}){c.status === 'playable' ? ' — Actif' : ''}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* === MISSIONS === */}
          {snap.menuTab === 'missions' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display font-bold text-2xl text-[#f4f1ea]">
                    Journal des missions — Kandi
                  </h2>
                  <p className="text-xs text-[#f4f1ea]/68">
                    {snap.completedMissionIds.length} / {ALL_MISSIONS.length} missions accomplies ·{' '}
                    {snap.discoveredDistricts.length} / {snap.totalDistricts} quartiers découverts
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={onStartFreeDelivery}
                    className="px-4 py-2 rounded-md bg-white/10 hover:bg-white/15 text-xs font-medium text-[#f4f1ea] cursor-pointer transition-colors"
                  >
                    {snap.deliveryActive ? 'Livraison en cours' : 'Lancer une livraison express'}
                  </button>
                  <button
                    onClick={onStartPassengerRide}
                    className="px-4 py-2 rounded-md bg-[#1b5e3f] hover:bg-[#237750] text-xs font-medium text-[#f4f1ea] cursor-pointer transition-colors"
                  >
                    {snap.rideActive && snap.rideLabel ? `Course : ${snap.rideLabel}` : 'Course passager (Taxi/Moto)'}
                  </button>
                </div>
              </div>

              {(
                [
                  {
                    title: 'Chapitre 1 : Les débuts à Kandi',
                    items: CHAPTER_1_MISSIONS,
                    doneLabel: snap.chapterComplete ? 'Terminé' : null,
                  },
                  {
                    title: 'Chapitre 2 : Les routes de l’Alibori',
                    items: CHAPTER_2_MISSIONS,
                    doneLabel: snap.chapter2Complete ? 'Terminé' : null,
                  },
                  {
                    title: 'Chapitre 3 : L’Alibori en mouvement',
                    items: CHAPTER_3_MISSIONS,
                    doneLabel: snap.chapter3Complete ? 'Terminé' : null,
                  },
                  {
                    title: 'Chapitre 4 : Vers Guéné et l’économie locale',
                    items: CHAPTER_4_MISSIONS,
                    doneLabel: snap.chapter4Complete ? 'Terminé' : null,
                  },
                ] as const
              ).map((chapter) => (
                <div key={chapter.title}>
                  <div className="flex items-center gap-2 mb-2">
                    <h3 className="font-display font-bold text-lg text-[#e5a93b]">{chapter.title}</h3>
                    {chapter.doneLabel && (
                      <span className="text-xs text-[#4ade80] flex items-center gap-1">
                        <Check className="w-3.5 h-3.5" /> {chapter.doneLabel}
                      </span>
                    )}
                  </div>
                  <div className="divide-y divide-white/10 border-t border-white/10">
                    {chapter.items.map((m) => {
                      const done = snap.completedMissionIds.includes(m.id);
                      const active = snap.activeMission?.def.id === m.id;
                      return (
                        <div key={m.id} className="py-3.5 flex flex-wrap items-start justify-between gap-4">
                          <div className="max-w-xl">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-sm font-semibold text-[#f4f1ea]">
                                {m.number}. {m.title}
                              </span>
                              <span className="text-xs text-[#f4f1ea]/55">
                                · {formatFCFA(m.rewardMoney)} · +{m.rewardReputation} rép.
                              </span>
                              {done && (
                                <span className="text-xs text-[#4ade80] flex items-center gap-1">
                                  <Check className="w-3.5 h-3.5" /> Terminée
                                </span>
                              )}
                              {active && (
                                <span className="text-xs text-[#e5a93b] font-medium">En cours</span>
                              )}
                            </div>
                            <p className="text-xs text-[#f4f1ea]/72 mt-1">{m.summary}</p>
                            {active && snap.activeMission && (
                              <p className="text-xs text-[#e5a93b] mt-1">
                                Objectif actuel : {snap.activeMission.objective.label}
                              </p>
                            )}
                          </div>
                          {!done && !active && (
                            <button
                              onClick={() => onStartMission(m.id)}
                              className="px-3.5 py-1.5 rounded bg-[#e5a93b] hover:bg-[#efb951] text-[#111315] font-semibold text-xs cursor-pointer transition-colors"
                            >
                              Activer
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* === INVENTAIRE === */}
          {snap.menuTab === 'inventory' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <h3 className="font-display font-bold text-xl text-[#f4f1ea] mb-3">Nourriture & Objets</h3>
                <div className="space-y-2">
                  {Object.entries(snap.inventory).length === 0 ? (
                    <p className="text-xs text-[#f4f1ea]/60">
                      Aucun objet. Visitez le Grand Marché ou la Boutique pour acheter des provisions.
                    </p>
                  ) : (
                    Object.entries(snap.inventory).map(([id, qty]) => {
                      const def = SHOP_CATALOG.find((i) => i.id === id);
                      if (!def) return null;
                      return (
                        <div key={id} className="flex items-center justify-between py-2 border-b border-white/10">
                          <div>
                            <div className="text-xs font-semibold text-[#f4f1ea]">
                              {def.name} ×{qty}
                            </div>
                            <div className="text-[11px] text-[#f4f1ea]/60">{def.description}</div>
                          </div>
                          <button
                            onClick={() => onUseItem(id)}
                            className="px-3 py-1 rounded bg-[#1b5e3f] hover:bg-[#237750] text-[#f4f1ea] text-xs font-medium cursor-pointer"
                          >
                            Utiliser
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              <div>
                <h3 className="font-display font-bold text-xl text-[#f4f1ea] mb-3">Tenues</h3>
                <div className="space-y-2">
                  {snap.ownedOutfits.map((oid) => (
                    <div key={oid} className="flex items-center justify-between py-2 border-b border-white/10">
                      <span className="text-xs font-medium text-[#f4f1ea]">{OUTFIT_PALETTES[oid].name}</span>
                      <button
                        onClick={() => onEquipOutfit(oid)}
                        className={`px-3 py-1 rounded text-xs font-medium cursor-pointer ${
                          snap.outfit === oid
                            ? 'bg-[#e5a93b] text-[#111315]'
                            : 'bg-white/10 hover:bg-white/15 text-[#f4f1ea]'
                        }`}
                      >
                        {snap.outfit === oid ? 'Équipée' : 'Porter'}
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="font-display font-bold text-xl text-[#f4f1ea] mb-3">Garage</h3>
                <div className="space-y-2">
                  {snap.ownedVehicles.map((vt) => (
                    <div key={vt} className="flex items-center justify-between py-2 border-b border-white/10">
                      <span className="text-xs font-medium text-[#f4f1ea]">{VEHICLE_SPECS[vt].name}</span>
                      <button
                        onClick={() => {
                          onSpawnVehicle(vt);
                          onResume();
                        }}
                        className="px-3 py-1 rounded bg-white/10 hover:bg-white/15 text-[#f4f1ea] text-xs font-medium cursor-pointer"
                      >
                        Appeler
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* === BOUTIQUE === */}
          {snap.menuTab === 'shop' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-2xl text-[#f4f1ea]">Commerces & Garage de Kandi</h2>
                <span className="font-display font-bold text-xl text-[#e5a93b] tabular-nums">
                  {formatFCFA(snap.money)}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {SHOP_CATALOG.map((item) => {
                  const ownedOutfit = item.outfitId && snap.ownedOutfits.includes(item.outfitId);
                  const ownedVeh = item.vehicleType && snap.ownedVehicles.includes(item.vehicleType);
                  const ownedUp = item.upgradeKey && snap.vehicleUpgrades.includes(item.upgradeKey);
                  const owned = Boolean(ownedOutfit || ownedVeh || ownedUp);
                  const canAfford = snap.money >= item.price;
                  return (
                    <div
                      key={item.id}
                      className="border border-white/10 rounded-md p-3.5 flex items-center justify-between gap-3"
                    >
                      <div>
                        <div className="text-xs font-semibold text-[#f4f1ea]">{item.name}</div>
                        <div className="text-[11px] text-[#f4f1ea]/65 mt-0.5">{item.description}</div>
                        <div className="text-xs text-[#e5a93b] font-medium mt-1 tabular-nums">
                          {owned ? (ownedUp ? 'Installée' : 'Déjà possédé') : formatFCFA(item.price)}
                        </div>
                      </div>
                      <button
                        onClick={() => onBuyItem(item.id)}
                        disabled={Boolean(ownedUp) || (!owned && !canAfford)}
                        className={`px-3.5 py-2 rounded text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                          ownedUp
                            ? 'bg-white/5 text-[#4ade80] cursor-default'
                            : owned
                              ? 'bg-white/12 hover:bg-white/20 text-[#f4f1ea]'
                              : canAfford
                                ? 'bg-[#e5a93b] hover:bg-[#efb951] text-[#111315]'
                                : 'bg-white/5 text-[#f4f1ea]/35 cursor-not-allowed'
                        }`}
                      >
                        {ownedUp ? 'Installée' : ownedOutfit ? 'Porter' : ownedVeh ? 'Appeler' : 'Acheter'}
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Commerce Alibori — Legal buy & resell */}
              <div className="border-t border-white/10 pt-5">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h3 className="font-display font-bold text-xl text-[#e5a93b]">
                      Commerce Alibori (achat / revente licite)
                    </h3>
                    <p className="text-[11px] text-[#f4f1ea]/65">
                      Achetez des lots régionaux et revendez-les pour faire grandir votre capital et votre réputation.
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {TRADE_GOODS.map((good) => {
                    const qty = snap.tradeCargo[good.id] ?? 0;
                    const canBuy = snap.money >= good.buyPrice;
                    return (
                      <div key={good.id} className="border border-white/10 rounded-md p-3.5 space-y-2">
                        <div>
                          <div className="text-xs font-semibold text-[#f4f1ea]">{good.name}</div>
                          <div className="text-[11px] text-[#f4f1ea]/60">
                            {good.origin} · Stock : <span className="text-[#f4f1ea] tabular-nums">{qty}</span>
                          </div>
                          <div className="text-[11px] text-[#e5a93b] mt-1 tabular-nums">
                            Achat {formatFCFA(good.buyPrice)} · Revente {formatFCFA(good.sellPrice)}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => onBuyTradeGood(good.id)}
                            disabled={!canBuy}
                            className={`flex-1 py-1.5 rounded text-xs font-semibold cursor-pointer ${
                              canBuy
                                ? 'bg-[#e5a93b] hover:bg-[#efb951] text-[#111315]'
                                : 'bg-white/5 text-[#f4f1ea]/35 cursor-not-allowed'
                            }`}
                          >
                            Acheter
                          </button>
                          <button
                            onClick={() => onSellTradeGood(good.id)}
                            disabled={qty <= 0}
                            className={`flex-1 py-1.5 rounded text-xs font-semibold cursor-pointer ${
                              qty > 0
                                ? 'bg-[#1b5e3f] hover:bg-[#237750] text-[#f4f1ea]'
                                : 'bg-white/5 text-[#f4f1ea]/35 cursor-not-allowed'
                            }`}
                          >
                            Revendre
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* === PARAMÈTRES === */}
          {snap.menuTab === 'settings' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-5">
                <div>
                  <div className="text-xs font-semibold text-[#f4f1ea] mb-2">
                    Profil graphique (optimisé PC / Intel UHD)
                  </div>
                  <div className="flex items-center gap-1 p-1 bg-white/5 rounded-md inline-flex">
                    {(
                      [
                        ['eco', 'Économique'],
                        ['balanced', 'Équilibré'],
                        ['quality', 'Qualité'],
                      ] as Array<[QualityProfile, string]>
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        onClick={() => onUpdateSettings({ quality: id })}
                        className={`px-3.5 py-1.5 rounded text-xs font-medium cursor-pointer ${
                          snap.settings.quality === id
                            ? 'bg-[#f4f1ea] text-[#111315]'
                            : 'text-[#f4f1ea]/75 hover:text-[#f4f1ea]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs font-semibold text-[#f4f1ea] mb-2">
                    <span>Audio</span>
                    <button
                      onClick={() => onUpdateSettings({ muted: !snap.settings.muted })}
                      className="flex items-center gap-1 text-[#e5a93b] cursor-pointer"
                    >
                      {snap.settings.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                      {snap.settings.muted ? 'Coupé' : 'Actif'}
                    </button>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={snap.settings.volume}
                    onChange={(e) => onUpdateSettings({ volume: parseFloat(e.target.value) })}
                    className="w-full accent-[#e5a93b]"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs font-semibold text-[#f4f1ea] mb-2">
                    <span>Sensibilité caméra</span>
                    <span className="tabular-nums text-[#f4f1ea]/70">
                      {snap.settings.cameraSensitivity.toFixed(1)}×
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.4}
                    max={2.2}
                    step={0.1}
                    value={snap.settings.cameraSensitivity}
                    onChange={(e) => onUpdateSettings({ cameraSensitivity: parseFloat(e.target.value) })}
                    className="w-full accent-[#e5a93b]"
                  />
                </div>

                <label className="flex items-center gap-2.5 text-xs text-[#f4f1ea]/85 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={snap.settings.touchControls}
                    onChange={(e) => onUpdateSettings({ touchControls: e.target.checked })}
                    className="accent-[#e5a93b]"
                  />
                  Afficher les commandes tactiles (Android / mobile)
                </label>
              </div>

              <div className="space-y-5">
                <div>
                  <div className="text-xs font-semibold text-[#f4f1ea] mb-2">Moment de la journée</div>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      ['Matin', 8],
                      ['Midi', 12.5],
                      ['Après-midi', 16],
                      ['Soir', 18.2],
                      ['Nuit', 22],
                    ].map(([label, h]) => (
                      <button
                        key={label as string}
                        onClick={() => onSetTimePreset(h as number)}
                        className="px-3 py-1.5 rounded bg-white/10 hover:bg-white/15 text-xs text-[#f4f1ea] cursor-pointer"
                      >
                        {label as string}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-xs font-semibold text-[#f4f1ea] mb-2">Météo</div>
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        ['sunny', 'Ensoleillé'],
                        ['cloudy', 'Nuageux'],
                        ['rain', 'Pluie'],
                      ] as Array<[WeatherType, string]>
                    ).map(([w, label]) => (
                      <button
                        key={w}
                        onClick={() => onSetWeatherPreset(w)}
                        className={`px-3 py-1.5 rounded text-xs cursor-pointer ${
                          snap.weather === w
                            ? 'bg-[#e5a93b] text-[#111315] font-semibold'
                            : 'bg-white/10 hover:bg-white/15 text-[#f4f1ea]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Real measured performance readout inside Settings only */}
                <div className="border-t border-white/10 pt-4 text-xs text-[#f4f1ea]/75 space-y-1.5">
                  <div className="font-semibold text-[#f4f1ea]">Mesures réelles (cette session)</div>
                  <div className="flex justify-between tabular-nums">
                    <span>Images par seconde</span>
                    <span className="text-[#f4f1ea]">{snap.perfStats.fps || '—'} FPS</span>
                  </div>
                  <div className="flex justify-between tabular-nums">
                    <span>Temps de rendu frame</span>
                    <span className="text-[#f4f1ea]">{snap.perfStats.frameMs} ms</span>
                  </div>
                  <div className="flex justify-between tabular-nums">
                    <span>Appels de dessin WebGL</span>
                    <span className="text-[#f4f1ea]">{snap.perfStats.drawCalls}</span>
                  </div>
                  <div className="flex justify-between tabular-nums">
                    <span>Chargement initial</span>
                    <span className="text-[#f4f1ea]">{snap.perfStats.loadTimeMs} ms</span>
                  </div>
                  {snap.perfStats.memoryMb !== null && (
                    <div className="flex justify-between tabular-nums">
                      <span>Mémoire JS utilisée</span>
                      <span className="text-[#f4f1ea]">{snap.perfStats.memoryMb} Mo</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
