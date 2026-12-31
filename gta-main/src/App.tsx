/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import { Game } from './core/Game';
import type { GameSnapshot } from './types';
import { MainMenu } from './ui/MainMenu';
import { HUD } from './ui/HUD';
import { GameMenus } from './ui/GameMenus';

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const gameRef = useRef<Game | null>(null);
  const [snap, setSnap] = useState<GameSnapshot | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const game = new Game(container, (next) => {
      setSnap(next);
    });
    gameRef.current = game;

    return () => {
      game.dispose();
      gameRef.current = null;
    };
  }, []);

  const game = gameRef.current;

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#0e1012]">
      {/* Dedicated isolated WebGL canvas container */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full" />

      {snap && !snap.started && !snap.menuTab && (
        <MainMenu
          hasSave={snap.hasSave}
          quality={snap.settings.quality}
          onNewGame={() => game?.startNewGame()}
          onContinue={() => game?.continueGame()}
          onQualityChange={(q) => game?.setQuality(q)}
          onOpenSettings={() => game?.setMenuTab('settings')}
        />
      )}

      {snap && snap.started && (
        <HUD
          snap={snap}
          onOpenTab={(tab) => game?.setMenuTab(tab)}
          onInteract={() => game?.triggerInteract()}
          onVehicle={() => game?.triggerEnterExitVehicle()}
          onHorn={() => game?.triggerHorn()}
          onCycleCamera={() => game?.cycleCamera()}
          onAdvanceDialogue={() => game?.advanceDialogue()}
          onTouchChange={(partial) => game?.setTouchInput(partial)}
        />
      )}

      {snap && snap.menuTab && (
        <GameMenus
          snap={snap}
          onSelectTab={(tab) => game?.setMenuTab(tab)}
          onResume={() => game?.setMenuTab(null)}
          onSave={() => game?.saveGame(false)}
          onReturnTitle={() => game?.returnToTitle()}
          onStartMission={(id) => game?.selectMission(id)}
          onStartFreeDelivery={() => game?.startFreeDelivery()}
          onStartPassengerRide={() => game?.startPassengerRide()}
          onBuyTradeGood={(id) => game?.buyTradeGood(id)}
          onSellTradeGood={(id) => game?.sellTradeGood(id)}
          onBuyItem={(id) => game?.buyShopItem(id)}
          onUseItem={(id) => game?.useInventoryItem(id)}
          onEquipOutfit={(o) => game?.equipOutfit(o)}
          onSpawnVehicle={(v) => game?.spawnOwnedVehicleNearPlayer(v)}
          onUpdateSettings={(p) => game?.applySettings(p)}
          onSetTimePreset={(h) => game?.setTimePreset(h)}
          onSetWeatherPreset={(w) => game?.setWeatherPreset(w)}
        />
      )}
    </div>
  );
}
