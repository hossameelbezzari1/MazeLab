import React from 'react';
import { Play, Pause, Square, RotateCcw, Eye, Camera, RefreshCw } from 'lucide-react';
import type { CameraView, PlaybackSpeed } from '@/Types/simulation';
import { Button } from '@/Components/UI/Button';

interface SimulationControlsProps {
  isRunning: boolean;
  isPaused: boolean;
  canReplay: boolean;
  speed: PlaybackSpeed;
  cameraView: CameraView;
  onRun: () => void;
  onPause: () => void;
  onResume: () => void;
  onStop: () => void;
  onReset: () => void;
  onReplay: () => void;
  onSpeedChange: (speed: PlaybackSpeed) => void;
  onToggleView: () => void;
  onResetCamera: () => void;
}

const SPEEDS: PlaybackSpeed[] = [0.5, 1, 2, 4];

export const SimulationControls: React.FC<SimulationControlsProps> = ({
  isRunning,
  isPaused,
  canReplay,
  speed,
  cameraView,
  onRun,
  onPause,
  onResume,
  onStop,
  onReset,
  onReplay,
  onSpeedChange,
  onToggleView,
  onResetCamera,
}) => {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {!isRunning ? (
          <Button variant="primary" onClick={onRun} className="flex-1">
            <Play className="h-4 w-4" /> Lancer
          </Button>
        ) : isPaused ? (
          <Button variant="primary" onClick={onResume} className="flex-1">
            <Play className="h-4 w-4" /> Reprendre
          </Button>
        ) : (
          <Button variant="secondary" onClick={onPause} className="flex-1">
            <Pause className="h-4 w-4" /> Pause
          </Button>
        )}

        <Button variant="danger" onClick={onStop} disabled={!isRunning}>
          <Square className="h-3.5 w-3.5" /> Arrêter
        </Button>

        <Button variant="secondary" onClick={onReset} title="Réinitialiser le trajet">
          <RotateCcw className="h-4 w-4" />
        </Button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-1">
          <span className="text-slate-500">Vitesse :</span>
          {SPEEDS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => onSpeedChange(s)}
              className={`rounded-md px-2 py-1 font-medium cursor-pointer ${
                speed === s
                  ? 'bg-sky-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              ×{s}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1">
          <Button variant="ghost" size="sm" onClick={onToggleView}>
            <Eye className="h-3.5 w-3.5" />
            {cameraView === 'isometric' ? 'Dessus' : '3D Iso'}
          </Button>
          <Button variant="ghost" size="sm" onClick={onResetCamera} title="Réinitialiser caméra">
            <Camera className="h-3.5 w-3.5" />
          </Button>
          {canReplay && !isRunning && (
            <Button variant="ghost" size="sm" onClick={onReplay} title="Rejouer la trajectoire">
              <RefreshCw className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};
