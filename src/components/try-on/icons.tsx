import type { ReactNode } from "react";

const PATHS: Record<string, string> = {
  cam: "M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3zM12 16a3 3 0 1 0 0-6 3 3 0 0 0 0 6",
  plus: "M12 5v14M5 12h14",
  minus: "M5 12h14",
  undo: "M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3",
  full: "M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7",
  x: "M18 6L6 18M6 6l12 12",
  down: "M12 3v12M7 10l5 5 5-5M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2",
  arrow: "M9 18l6-6-6-6",
};

export function Icon({ name, size = 20 }: { name: string; size?: number }): ReactNode {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={PATHS[name] ?? PATHS.plus} />
    </svg>
  );
}

export const TYPE_ICONS: Record<string, string> = {
  wave: "M4 5h32M6 5q3 14 0 27M12 5q-3 14 0 27M18 5q3 14 0 27M24 5q-3 14 0 27M30 5q3 14 0 27M35 5q-2 14 0 27",
  pleat: "M4 5h32M6 5l2 6-3 21h9l-3-21 2-6M18 5l2 6-3 21h9l-3-21 2-6M29 5l2 6-3 21h8",
  grommet: "M2 9h36M6 5v27M15 5v27M24 5v27M34 5v27M10.500 9m-2.500 0a2.500 2.500 0 1 0 5 0 2.500 2.500 0 1 0-5 0M19.500 9m-2.500 0a2.500 2.500 0 1 0 5 0 2.500 2.500 0 1 0-5 0M29 9m-2.500 0a2.500 2.500 0 1 0 5 0 2.500 2.500 0 1 0-5 0",
  roman: "M4 5h32M6 5v24h28V5M6 12h28M6 18h28M6 24h28",
  blinds: "M4 5h32M6 9h28M6 13h28M6 17h28M6 21h28M6 25h28M6 29h28M12 5v24M28 5v24",
  roller: "M4 4h32v5H4zM7 9v18h26V9M7 24h26M20 27v5",
};

export function TypeIcon({ type }: { type: string }): ReactNode {
  return (
    <svg viewBox="0 0 40 36" aria-hidden="true">
      <path d={TYPE_ICONS[type] ?? TYPE_ICONS.wave} />
    </svg>
  );
}
