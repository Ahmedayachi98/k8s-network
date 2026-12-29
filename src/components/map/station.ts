/** Shared by every map: the home page city, the lesson cards and the lesson diagram. */
export type Icon = 'internet' | 'dns' | 'pod' | 'svc' | 'ing' | 'netpol';
export type LineColour = 'blue' | 'green' | 'violet' | 'pink' | 'plain';
export type Box = [x: number, y: number, width: number, height: number];

export interface Station {
  id: string;
  icon: Icon;
  x: number;
  y: number;
  /** Label centre, relative to the station. */
  label: [number, number];
  name: string;
  detail?: string;
  extra?: string;
}

/** Label size, from the width of one letter in each font. */
export function pillSize({ name, detail = '', extra = '' }: Pick<Station, 'name' | 'detail' | 'extra'>) {
  const width = Math.ceil(Math.max(name.length * 7.2, detail.length * 7.5, extra.length * 7.2) + 16);
  return { width, height: 22 + (detail ? 14 : 0) + (extra ? 15 : 0) };
}

export const roundedBox = (x: number, y: number, w: number, h: number, r = 18) =>
  `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${2 * r - w}a${r} ${r} 0 0 1 ${-r} ${-r}v${2 * r - h}a${r} ${r} 0 0 1 ${r} ${-r}z`;

/** Continue a trip along another track. */
export const join = (...paths: string[]) => paths.map((d, i) => (i ? d.replace('M', 'L') : d)).join('');
