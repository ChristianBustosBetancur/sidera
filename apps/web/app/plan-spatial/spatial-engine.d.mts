export type Mode = 'blocks'|'exploded'|'helix'|'wave';
export type Preset = 'original'|'playground';
export interface SpatialConfig {
  completed: number;
  total: number;
  inProgress: number;
  mode: Mode;
  preset: Preset;
  playing: boolean;
  visible: boolean;
}
export function mountSpatial(canvas: HTMLCanvasElement, initial?: Partial<SpatialConfig>): {
  update(next: Partial<SpatialConfig>): void;
  destroy(): void;
};
