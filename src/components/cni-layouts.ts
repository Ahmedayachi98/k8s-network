/** The path of a new Pod, drawn twice: a wide version for large screens and a tall one for phones. */
import type { Box } from './map/station';

type Point = [x: number, y: number];

/**
 * Moments of the story. The whole number is the step of the lesson. Steps 5 and 6 have several moments,
 * which follow each other by themselves.
 */
export const at = {
  callPlugin: 5, install: 5.1, vethPair: 5.2, eth0: 5.3, otherEnd: 5.4, ipAndRoutes: 5.5,
  result: 6, ready: 6.1, startApp: 6.2, runApp: 6.3, packet: 6.4,
} as const;

export interface Arrow {
  id: string;
  /** The number on the drawing. */
  number: string;
  /** The moment that lights it up. */
  from: number;
  /** A later moment that uses it again. */
  again?: number;
  points: Point[];
  badge?: Point;
}

export interface CniLayout {
  name: 'wide' | 'tall';
  width: number;
  height: number;
  node: Box;
  nodeLabel: { at: Point; end?: boolean };
  api: Box;
  kubelet: Box;
  runtime: Box;
  cni: Box;
  /** The two network namespaces. */
  room: Box;
  roomLabel: Point;
  root: Box;
  rootLabel: Point;
  container: Box;
  /** "No network yet", then the Pod IP. */
  notice: Point;
  /** The two ends of the cable, and the node's own network card. */
  eth0: { at: Point; label: Point };
  veth: { at: Point; label: Point };
  nodeEth0: { at: Point; label: Point };
  bridge: Point;
  inside: Point[];
  cable: Point[];
  toNodeEth0: Point[];
  out: Point[];
  /** Labels of the four actions of the plugin. */
  actions: [Point, Point, Point, Point];
  arrows: Arrow[];
}

export const wide: CniLayout = {
  name: 'wide',
  width: 780,
  height: 430,
  node: [158, 14, 612, 402],
  nodeLabel: { at: [176, 42] },
  api: [10, 60, 124, 48],
  kubelet: [182, 60, 110, 48],
  runtime: [340, 60, 146, 48],
  cni: [570, 60, 146, 48],
  room: [182, 180, 260, 214],
  roomLabel: [200, 207],
  root: [510, 180, 242, 214],
  rootLabel: [528, 207],
  container: [204, 270, 122, 56],
  notice: [372, 358],
  eth0: { at: [410, 298], label: [410, 327] },
  veth: { at: [554, 298], label: [554, 327] },
  nodeEth0: { at: [704, 298], label: [704, 327] },
  bridge: [631, 250],
  inside: [[326, 298], [410, 298]],
  cable: [[410, 298], [554, 298]],
  toNodeEth0: [[554, 298], [704, 298]],
  out: [[704, 298], [800, 298]],
  actions: [[476, 330], [382, 254], [602, 358], [372, 358]],
  arrows: [
    { id: '2', number: '2', from: 2, points: [[134, 84], [182, 84]], badge: [146, 60] },
    { id: '3', number: '3', from: 3, again: at.startApp, points: [[292, 75], [340, 75]], badge: [316, 52] },
    { id: '4', number: '4', from: 4, points: [[411, 108], [411, 180]], badge: [390, 144] },
    { id: '5a', number: '5a', from: at.callPlugin, points: [[486, 75], [570, 75]], badge: [528, 52] },
    { id: '5b', number: '5b', from: at.install, points: [[616, 108], [616, 124], [596, 144], [496, 144], [476, 164], [476, 286]], badge: [560, 164] },
    { id: 'result', number: '6a', from: at.result, points: [[570, 95], [486, 95]], badge: [528, 119] },
    { id: 'ready', number: '6a', from: at.ready, points: [[340, 95], [292, 95]], badge: [316, 119] },
    { id: 'run', number: '6b', from: at.runApp, points: [[356, 108], [356, 212], [308, 260], [308, 270]], badge: [334, 150] },
  ],
};

export const tall: CniLayout = {
  name: 'tall',
  width: 380,
  height: 560,
  node: [8, 78, 364, 474],
  nodeLabel: { at: [354, 104], end: true },
  api: [20, 10, 142, 44],
  kubelet: [20, 116, 142, 46],
  runtime: [20, 214, 142, 58],
  cni: [20, 326, 142, 48],
  room: [206, 140, 152, 204],
  roomLabel: [220, 165],
  root: [20, 420, 338, 122],
  rootLabel: [36, 446],
  container: [214, 198, 134, 44],
  notice: [296, 270],
  eth0: { at: [226, 304], label: [258, 308.5] },
  veth: { at: [226, 462], label: [268, 466.5] },
  nodeEth0: { at: [76, 496], label: [76, 524] },
  bridge: [196, 514],
  inside: [[226, 242], [226, 304]],
  cable: [[226, 304], [226, 462]],
  toNodeEth0: [[226, 462], [226, 484], [214, 496], [76, 496]],
  out: [[76, 496], [-20, 496]],
  actions: [[282, 370], [292, 326], [140, 402], [296, 270]],
  arrows: [
    { id: '2', number: '2', from: 2, points: [[91, 54], [91, 116]], badge: [114, 66] },
    { id: '3', number: '3', from: 3, again: at.startApp, points: [[76, 162], [76, 214]], badge: [52, 188] },
    { id: '4', number: '4', from: 4, points: [[162, 258], [206, 258]], badge: [184, 283] },
    { id: '5a', number: '5a', from: at.callPlugin, points: [[76, 272], [76, 326]], badge: [51, 299] },
    { id: '5b', number: '5b', from: at.install, points: [[162, 350], [214, 350]], badge: [186, 374] },
    { id: 'result', number: '6a', from: at.result, points: [[108, 326], [108, 272]], badge: [134, 299] },
    { id: 'ready', number: '6a', from: at.ready, points: [[108, 214], [108, 162]], badge: [134, 188] },
    { id: 'run', number: '6b', from: at.runApp, points: [[162, 228], [214, 228]], badge: [185, 205] },
  ],
};

/** The road of the real packet, from the app to the world outside the node. */
export const road = ({ container, inside, cable, toNodeEth0, out }: CniLayout): Point[] => {
  const [start] = inside;
  const middle: Point = start![0] === container[0] + container[2] ? [start![0] - 20, start![1]] : [start![0], start![1] - 20];
  return [middle, ...inside, ...cable.slice(1), ...toNodeEth0.slice(1), ...out.slice(1)];
};

export const path = (points: Point[]) => points.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join('');

const REACH = 15;
function beyond([x, y]: Point, [fromX, fromY]: Point): Point {
  const length = Math.hypot(x - fromX, y - fromY);
  return [x + ((x - fromX) / length) * REACH, y + ((y - fromY) / length) * REACH];
}

/** The trip of a message starts and ends a little inside the boxes, because createPacket leaves room for a station. */
export function trip(points: Point[]): string {
  const first = beyond(points[0]!, points[1]!);
  const last = beyond(points.at(-1)!, points.at(-2)!);
  return path([first, ...points.slice(1, -1), last]);
}

/** Position and angle of the arrow head. */
export function head(points: Point[]): string {
  const [x, y] = points.at(-1)!;
  const [fromX, fromY] = points.at(-2)!;
  return `translate(${x} ${y}) rotate(${(Math.atan2(y - fromY, x - fromX) * 180) / Math.PI})`;
}
