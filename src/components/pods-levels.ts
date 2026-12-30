/**
 * The drawing has three levels: a Pod, its node, and two nodes. Each level is drawn in its own frame,
 * and sits inside the next level as a small part of it. The camera shows one frame at a time.
 */
export const frame = { width: 380, height: 480 };

export interface Placement {
  x: number;
  y: number;
  scale: number;
}

/** Where each level sits inside the next one: Pod A inside Node 1, then Node 1 beside Node 2. */
const inside: Placement[] = [
  { x: 20, y: 80, scale: 0.42 },
  { x: 0.6, y: 0.6, scale: 0.53 },
];

/** The level on screen in each step of the lesson. The last three steps look at the same two nodes. */
export const levelOfStep = [0, 1, 2, 2, 2];

export const transform = ({ x, y, scale }: Placement, unit = '') => `translate(${x}${unit}, ${y}${unit}) scale(${scale})`;

export function placementOf(level: number): Placement {
  const placement = inside[level];
  if (!placement) throw new Error(`Level ${level} is not inside another level`);
  return placement;
}

/** The camera move that makes one level fill the picture. It undoes every placement around that level. */
export function camera(level: number): Placement {
  let [x, y, scale] = [0, 0, 1];
  for (const outer of inside.slice(level)) {
    x = outer.x + outer.scale * x;
    y = outer.y + outer.scale * y;
    scale *= outer.scale;
  }
  return { x: -x / scale, y: -y / scale, scale: 1 / scale };
}
