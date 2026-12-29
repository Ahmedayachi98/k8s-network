/** A packet is a short piece of its route, so it bends around corners like a train. */
export interface PacketView {
  group: SVGGElement;
  head: SVGPathElement;
  trail: SVGPathElement;
  total: number;
}

const HEAD = 7;
const TRAIL = 30;
/** Keep packets out of the station icons at both ends. */
const STATION = 16;
const SVG = 'http://www.w3.org/2000/svg';

export function createPacket(route: SVGPathElement, layer: Element): PacketView {
  const group = document.createElementNS(SVG, 'g');
  group.setAttribute('class', 'packet');
  const [trail, head] = ['trail', 'head'].map((name) => {
    const path = document.createElementNS(SVG, 'path');
    path.setAttribute('class', name);
    path.setAttribute('d', route.getAttribute('d')!);
    group.append(path);
    return path;
  }) as [SVGPathElement, SVGPathElement];
  layer.append(group);
  return { group, head, trail, total: head.getTotalLength() };
}

function placeDash(path: SVGPathElement, start: number, length: number, total: number): void {
  path.setAttribute('stroke-dasharray', `${length} ${2 * total}`);
  path.setAttribute('stroke-dashoffset', String(-start));
}

/** Progress goes from 0 to 1. A packet that stops at a gate has a smaller gap at the end. */
export function placePacket({ head, trail, total }: PacketView, progress: number, endGap = STATION): void {
  const start = STATION + (total - HEAD - STATION - endGap) * progress;
  const trailStart = Math.max(STATION, start - TRAIL);
  placeDash(head, start, HEAD, total);
  placeDash(trail, trailStart, start - trailStart + HEAD, total);
}
