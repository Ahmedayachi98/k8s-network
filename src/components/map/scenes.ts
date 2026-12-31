/**
 * Small maps for the lesson cards, plus the diagram on the Service lesson page.
 * Every line uses only horizontal, vertical and 45 degree segments.
 */
import type { District, NumberOnly } from '../city/layouts';
import { ips } from '../city/layouts';
import type { Box, LineColour, Station } from './station';
import { join, roundedBox as box } from './station';

export interface Scene {
  name: string;
  width: number;
  height: number;
  cluster?: string;
  areas?: { text: string; x: number; y: number }[];
  nodes?: string[];
  plates?: Box[];
  tracks: { d: string; colour: LineColour; pod?: number }[];
  /** Trips for the packets. A blocked packet stops at the end of its path. */
  trips: { d: string; delay: number; blocked?: boolean }[];
  stations: (Station & { pod?: string })[];
  /** Small labels without a station. */
  notes?: { x: number; y: number; name: string; detail?: string; state?: string }[];
  gates?: { x: number; y: number; angle: number; closed?: boolean }[];
  list?: { box: Box; title: string; rows: string[] };
}

const [web0, web1, web2] = ips.web;

const pods: Scene = {
  name: 'pods',
  width: 300,
  height: 220,
  nodes: [box(8, 14, 168, 192), box(186, 14, 108, 192)],
  areas: [{ text: 'Node 1', x: 24, y: 192 }, { text: 'Node 2', x: 202, y: 192 }],
  tracks: [
    { d: 'M32 70V146', colour: 'blue' },
    { d: 'M32 70V46L44 34H228L240 46V104', colour: 'green' },
  ],
  trips: [
    { d: 'M32 70V146', delay: 0 },
    { d: 'M32 70V46L44 34H228L240 46V104', delay: 0.6 },
  ],
  stations: [
    { id: 'a', icon: 'pod', x: 32, y: 70, label: [74, 0], name: 'Pod web', detail: web0 },
    { id: 'b', icon: 'pod', x: 32, y: 146, label: [74, 0], name: 'Pod web', detail: web1 },
    { id: 'c', icon: 'pod', x: 240, y: 104, label: [0, 38], name: 'Pod db', detail: ips.db },
  ],
};

const dns: Scene = {
  name: 'dns',
  width: 300,
  height: 220,
  cluster: box(4, 6, 292, 208),
  plates: [[126, 18, 162, 58]],
  tracks: [
    { d: 'M52 150V69L74 47H150', colour: 'violet' },
    { d: 'M52 150H240', colour: 'green' },
  ],
  trips: [
    { d: 'M52 150V69L74 47H150', delay: 0 },
    { d: 'M52 150H240', delay: 1.6 },
  ],
  stations: [
    { id: 'web', icon: 'pod', x: 52, y: 150, label: [4, 40], name: 'Pod web', detail: web0 },
    { id: 'dns', icon: 'dns', x: 150, y: 47, label: [72, 0], name: 'DNS', detail: ips.dns },
    { id: 'db', icon: 'svc', x: 240, y: 150, label: [0, 40], name: 'Service db', detail: ips.dbService },
  ],
  notes: [{ x: 90, y: 100, name: 'db ?' }, { x: 204, y: 100, name: `db = ${ips.dbService}` }],
};

const types: Scene = {
  name: 'types',
  width: 300,
  height: 220,
  cluster: box(100, 6, 194, 208),
  areas: [{ text: 'Cluster', x: 112, y: 207 }],
  tracks: [
    { d: 'M34 110H52L118 44H132', colour: 'pink' },
    { d: 'M34 110H160', colour: 'green' },
    { d: 'M34 110H52L118 176H160', colour: 'blue' },
  ],
  trips: [
    { d: 'M34 110H160', delay: 0 },
    { d: 'M34 110H52L118 176H160', delay: 1.3 },
    { d: 'M34 110H52L118 44H128', delay: 2.2, blocked: true },
  ],
  stations: [
    { id: 'internet', icon: 'internet', x: 34, y: 110, label: [5, 40], name: 'Internet' },
    { id: 'clusterip', icon: 'svc', x: 160, y: 44, label: [74, 0], name: 'ClusterIP', detail: 'inside only' },
    { id: 'nodeport', icon: 'svc', x: 160, y: 110, label: [74, 0], name: 'NodePort', detail: 'port 30080' },
    { id: 'loadbalancer', icon: 'svc', x: 160, y: 176, label: [74, 0], name: 'LoadBalancer', detail: 'external IP' },
  ],
  gates: [{ x: 132, y: 44, angle: 90, closed: true }],
};

const gateway: Scene = {
  name: 'gateway',
  width: 300,
  height: 220,
  cluster: box(66, 6, 230, 208),
  plates: [[162, 77, 128, 66]],
  areas: [{ text: 'HTTPRoute', x: 211, y: 115 }],
  tracks: [
    { d: 'M32 110H120', colour: 'blue' },
    { d: 'M120 110L180 50', colour: 'green' },
    { d: 'M120 110L180 170', colour: 'violet' },
  ],
  trips: [
    { d: 'M32 110H120L180 50', delay: 0 },
    { d: 'M32 110H120L180 170', delay: 1.7 },
  ],
  stations: [
    { id: 'internet', icon: 'internet', x: 32, y: 110, label: [8, 34], name: 'Internet' },
    { id: 'gateway', icon: 'ing', x: 120, y: 110, label: [-14, -38], name: 'Gateway' },
    { id: 'web', icon: 'svc', x: 180, y: 50, label: [65, 0], name: 'Service web', detail: ips.webService },
    { id: 'api', icon: 'svc', x: 180, y: 170, label: [65, 0], name: 'Service api', detail: '10.96.0.42' },
  ],
  notes: [{ x: 185, y: 93, name: '/' }, { x: 185, y: 127, name: '/api' }],
};

const policy: Scene = {
  name: 'policy',
  width: 300,
  height: 220,
  plates: [[132, 14, 162, 192]],
  tracks: [
    { d: 'M56 50H210L236 76', colour: 'green' },
    { d: 'M56 158H122', colour: 'pink' },
  ],
  trips: [
    { d: 'M56 50H210L236 76', delay: 0 },
    { d: 'M56 158H126', delay: 1.2, blocked: true },
  ],
  stations: [
    { id: 'web', icon: 'pod', x: 56, y: 50, label: [0, 40], name: 'Pod web', detail: web0 },
    { id: 'test', icon: 'pod', x: 56, y: 158, label: [0, 38], name: 'Pod test', detail: ips.testOnNode1 },
    { id: 'db', icon: 'pod', x: 236, y: 76, label: [0, 40], name: 'Pod db', detail: ips.db },
    { id: 'policy', icon: 'netpol', x: 154, y: 180, label: [76, 0], name: 'NetworkPolicy', detail: 'allows web' },
  ],
  gates: [{ x: 132, y: 50, angle: 90 }, { x: 132, y: 158, angle: 90, closed: true }],
};

/** The large card on wide screens. */
const wideTracks = ['M196 168H244L326 86H340', 'M196 176H340', 'M196 184H262L276 198V316L290 330H340'];
export const serviceWide: Scene = {
  name: 'service-wide',
  width: 600,
  height: 560,
  cluster: box(4, 4, 592, 552, 24),
  areas: [
    { text: 'Cluster', x: 24, y: 32 },
    { text: 'Node 1', x: 310, y: 48 },
    { text: 'Node 2', x: 310, y: 278 },
  ],
  nodes: [box(292, 20, 292, 212), box(292, 250, 292, 290)],
  plates: [[136, 92, 120, 162]],
  tracks: [
    { d: 'M196 240V368', colour: 'plain' },
    { d: 'M56 176H196', colour: 'blue' },
    ...wideTracks.map((d) => ({ d, colour: 'blue' as const })),
  ],
  trips: wideTracks.map((d, i) => ({ d: join('M56 176H196', d), delay: i * 1.3 })),
  stations: [
    { id: 'client', icon: 'pod', x: 56, y: 176, label: [0, 32], name: 'Client Pod' },
    { id: 'service', icon: 'svc', x: 196, y: 176, label: [0, -47], name: 'Service web', detail: ips.webService, extra: 'stable IP' },
    ...ips.web.map((detail, i) => ({ id: `web${i}`, icon: 'pod' as const, x: 340, y: [86, 176, 330][i]!, label: [76, 0] as [number, number], name: 'Pod web', detail })),
    { id: 'db', icon: 'pod', x: 340, y: 450, label: [76, 0], name: 'Pod db', detail: ips.db },
  ],
  notes: [
    { x: 196, y: 224, name: 'app=web', detail: 'selector' },
    ...[86, 176, 330].map((y) => ({ x: 524, y, name: 'app=web', detail: 'ready' })),
    { x: 524, y: 450, name: 'app=db', detail: 'no match' },
  ],
  list: { box: [24, 368, 236, 156], title: 'EndpointSlice', rows: [web0, web1, web2] },
};

/** The lesson page diagram, and the large card on phones. */
const tallTracks = ['M52 132V230L68 246H136', 'M44 132V300L60 316H136', 'M36 132V414L52 430H136'];
export const serviceTall: Scene = {
  name: 'service-tall',
  width: 360,
  height: 484,
  areas: [
    { text: 'Node 1', x: 122, y: 214 },
    { text: 'Node 2', x: 122, y: 398 },
  ],
  nodes: [box(104, 190, 250, 168), box(104, 374, 250, 100)],
  plates: [[10, 96, 252, 72]],
  tracks: [
    { d: 'M44 34V132', colour: 'blue' },
    ...tallTracks.map((d, pod) => ({ d, colour: 'blue' as const, pod })),
  ],
  trips: tallTracks.map((d, i) => ({ d: join('M44 34V132', d), delay: i * 1.3 })),
  stations: [
    { id: 'client', icon: 'pod', x: 44, y: 34, label: [70, 0], name: 'Client Pod', detail: 'start' },
    { id: 'service', icon: 'svc', x: 44, y: 132, label: [73, 0], name: 'Service web', detail: ips.webService, extra: 'stable IP' },
    ...ips.web.map((detail, i) => ({ id: `web${i}`, pod: String(i), icon: 'pod' as const, x: 136, y: [246, 316, 430][i]!, label: [74, 0] as [number, number], name: 'Pod web', detail })),
  ],
  notes: [
    { x: 212, y: 132, name: 'app=web', detail: 'selector' },
    ...[246, 316, 430].map((y, i) => ({ x: 306, y, name: 'app=web', detail: 'Ready', state: String(i) })),
  ],
};

export const cardScenes: Record<Exclude<District, 'service' | NumberOnly>, Scene> = { pods, dns, types, gateway, policy };
