import { Play, RotateCcw, Settings } from 'lucide-react';
import type { QualityProfile } from '../types';

interface MainMenuProps {
  hasSave: boolean;
  quality: QualityProfile;
  onNewGame: () => void;
  onContinue: () => void;
  onQualityChange: (q: QualityProfile) => void;
  onOpenSettings: () => void;
}

export function MainMenu({
  hasSave,
  quality,
  onNewGame,
  onContinue,
  onQualityChange,
  onOpenSettings,
}: MainMenuProps) {
  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between p-6 md:p-12 pointer-events-none">
      {/* Subtle scrim for crisp readability without blocking the live 3D Kandi roundabout */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(105deg, rgba(12,14,17,0.82) 0%, rgba(12,14,17,0.42) 48%, rgba(12,14,17,0.12) 100%)',
        }}
      />

      {/* Top quiet line */}
      <div className="relative z-10 flex items-center justify-between">
        <div className="flex items-center gap-3 text-xs tracking-wide text-[#f4f1ea]/75">
          <span>Alibori, Nord-Bénin</span>
          <span aria-hidden="true">·</span>
          <span>Monde ouvert 3D</span>
          <span aria-hidden="true">·</span>
          <span>Chapitres 1 à 4</span>
        </div>
        <button
          onClick={onOpenSettings}
          className="pointer-events-auto hud-surface px-3.5 py-2 rounded-md text-xs font-medium text-[#f4f1ea] hover:bg-[#1e2228] transition-colors flex items-center gap-2 whitespace-nowrap cursor-pointer"
        >
          <Settings className="w-3.5 h-3.5" />
          Paramètres
        </button>
      </div>

      {/* Main focal title & actions */}
      <div className="relative z-10 max-w-xl my-auto">
        <div className="flex items-center gap-2 mb-3">
          <span className="inline-block w-6 h-1 bg-[#008751]" />
          <span className="inline-block w-6 h-1 bg-[#fcd116]" />
          <span className="inline-block w-6 h-1 bg-[#e8112d]" />
        </div>

        <h1 className="font-display font-bold text-6xl sm:text-7xl md:text-8xl leading-[0.9] tracking-tight text-[#f4f1ea]">
          BENINLIFE
        </h1>
        <p className="font-display font-medium text-xl sm:text-2xl tracking-[0.14em] text-[#e5a93b] mt-2">
          KANDI — THE BEGINNING
        </p>

        <p className="text-sm sm:text-base text-[#f4f1ea]/82 leading-relaxed mt-5 max-w-md">
          Explorez Kandi et la RNIE 2 vers Angaradébou et la borne de Guéné, visitez 6 intérieurs,
          conduisez motos et véhicules et accomplissez 26 missions sur quatre chapitres.
        </p>

        <div className="pointer-events-auto flex flex-wrap items-center gap-3 mt-8">
          <button
            onClick={onNewGame}
            className="px-6 py-3 rounded-md bg-[#e5a93b] hover:bg-[#efb951] text-[#111315] font-semibold text-sm flex items-center gap-2.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Play className="w-4 h-4 fill-current" />
            Nouvelle partie
          </button>

          {hasSave && (
            <button
              onClick={onContinue}
              className="px-5 py-3 rounded-md hud-surface hover:bg-[#1e2228] text-[#f4f1ea] font-medium text-sm flex items-center gap-2.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" />
              Continuer
            </button>
          )}
        </div>

        {/* Performance Profile Selector */}
        <div className="pointer-events-auto mt-8">
          <div className="text-xs text-[#f4f1ea]/65 mb-2">Profil graphique</div>
          <div className="inline-flex items-center gap-1 p-1 hud-surface rounded-md">
            {(
              [
                ['eco', 'Économique'],
                ['balanced', 'Équilibré'],
                ['quality', 'Qualité'],
              ] as Array<[QualityProfile, string]>
            ).map(([id, label]) => (
              <button
                key={id}
                onClick={() => onQualityChange(id)}
                className={`px-3 py-1.5 rounded text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  quality === id
                    ? 'bg-[#f4f1ea] text-[#111315]'
                    : 'text-[#f4f1ea]/75 hover:text-[#f4f1ea]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom quiet controls summary */}
      <div className="relative z-10 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-[#f4f1ea]/65">
        <span>ZQSD / WASD : Déplacer</span>
        <span>Souris : Caméra</span>
        <span>Shift : Courir</span>
        <span>Espace : Sauter</span>
        <span>E : Interagir</span>
        <span>F : Véhicule</span>
        <span>C : Vue</span>
        <span>M : Carte</span>
        <span>Tab : Missions</span>
      </div>
    </div>
  );
}
