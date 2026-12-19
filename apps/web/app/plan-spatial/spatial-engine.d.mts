export type Mode = 'helix'|'wave'|'orbit'|'mobius'|'sphere'|'knot';
export type Preset = 'original'|'playground';
export interface SpatialConfig {
  completed: number;
  total: number;
  inProgress: number;
  mode: Mode;
  preset: Preset;
  playing: boolean;
  autoCycle: boolean;
  interval: number;
  onModeChange?: (mode: Mode, index: number) => void;
}
export const MODES: readonly Mode[];
export function mountSpatial(canvas: HTMLCanvasElement, initial?: Partial<SpatialConfig>): {
  update(next: Partial<SpatialConfig>): void;
  destroy(): void;
};
