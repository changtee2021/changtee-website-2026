export const W: number;
export const H: number;
export const SCENE_WIN: Record<string, { x: number; y: number; w: number; h: number; floor: number }>;

export interface CurtainDesign {
  scene: string;
  type: string;
  hex: string;
  layers: string;
  dir: string;
  black: boolean;
  open: number;
  img?: string;
  win?: { x: number; y: number; w: number; h: number };
}

export function compose(
  ctx: CanvasRenderingContext2D,
  design: CurtainDesign,
  opts?: { before?: boolean; hex?: string; mark?: boolean },
): void;
export function thumb(design: CurtainDesign, before?: boolean): string;
export function loadPhoto(src: string): Promise<HTMLImageElement>;
