/**
 * The same small cluster drawn three times: wide for large screens, medium for
 * small laptops and tablets, and a simpler vertical one for phones.
 * Every line uses only horizontal, vertical and 45 degree segments.
 */
import type { Box, LineColour, Station as MapStation } from '../map/station';
import { join, roundedBox as box } from '../map/station';

export type District = 'pods' | 'service' | 'dns' | 'types' | 'gateway' | 'policy' | 'cilium' | 'hubble' | 'path';
/** These lessons are about the whole city. They have only a number, no plate of their own. */
export type NumberOnly = 'cilium' | 'hubble' | 'path';

export interface Track {
  d: string;
  colour: LineColour;
  /** Districts that light up this track. */
  in: District[];
  /** The web Pod this track needs, if any. */
  web?: number;
}

export interface Station extends MapStation {
  in: District[];
}

export interface CityLayout {
  name: 'wide' | 'medium' | 'phone';
  width: number;
  height: number;
  cluster: string;
  clusterLabel: [number, number];
  nodes: { d: string; name: string; label: [number, number] }[];
  plates: { district: Exclude<District, 'pods' | NumberOnly>; box: Box }[];
  /** Where each district shows its lesson number. */
  badges: Record<District, [x: number, y: number]>;
  tracks: Track[];
  stations: Station[];
  /** The barrier across the track. Angle 0 closes a vertical track. */
  gate: { x: number; y: number; angle: number };
  /** Full trips for the packets. The number at the end is the web Pod. */
  routes: Record<string, string>;
}

export const ips = {
  web: ['10.244.1.11', '10.244.1.12', '10.244.2.13'],
  db: '10.244.2.20',
  test: '10.244.2.31',
  /** The phone map has room for this Pod on node 1 only. */
  testOnNode1: '10.244.1.31',
  webService: '10.96.0.20',
  dbService: '10.96.0.31',
  dns: '10.96.0.10',
} as const;

interface Lines {
  internet: string;
  gateway: string;
  web: [string, string, string];
  network: string;
  /** DNS lines, by web Pod. */
  dns: (string | undefined)[];
  db: [string, string, string];
  policy: string;
  /** The same line, but it ends at the gate. */
  policyToGate: string;
  test: string;
}

function build(lines: Lines): Pick<CityLayout, 'tracks' | 'routes'> {
  const { internet, gateway, web, network, dns, db, policy, policyToGate, test } = lines;
  const tracks: Track[] = [
    { d: network, colour: 'plain', in: ['pods'] },
    { d: internet, colour: 'blue', in: ['gateway'] },
    { d: gateway, colour: 'blue', in: ['gateway'] },
    { d: test, colour: 'pink', in: ['policy'] },
    ...dns.flatMap((d, i): Track[] => (d ? [{ d, colour: 'violet', in: ['dns'], web: i }] : [])),
    ...web.map((d, i): Track => ({ d, colour: 'blue', in: ['service'], web: i })),
    ...db.map((d, i): Track => ({ d, colour: 'green', in: ['types', 'policy'], web: i })),
    { d: policy, colour: 'green', in: ['policy'] },
  ];
  const routes: Record<string, string> = { test: join(test, policyToGate) };
  web.forEach((d, i) => (routes[`in-${i}`] = join(internet, gateway, d)));
  db.forEach((d, i) => (routes[`db-${i}`] = join(d, policy)));
  dns.forEach((d, i) => d && (routes[`dns-${i}`] = d));
  return { tracks, routes };
}

type Places = Record<
  'internet' | 'gateway' | 'webService' | 'web0' | 'web1' | 'web2' | 'dns' | 'dbService' | 'gate' | 'db' | 'test',
  [x: number, y: number, labelX: number, labelY: number]
>;

function stations(places: Places): Station[] {
  const at = (id: keyof Places) => {
    const [x, y, lx, ly] = places[id];
    return { id, x, y, label: [lx, ly] as [number, number] };
  };
  return [
    { ...at('internet'), icon: 'internet', name: 'Internet', in: ['gateway'] },
    { ...at('gateway'), icon: 'ing', name: 'Gateway', in: ['gateway'] },
    { ...at('webService'), icon: 'svc', name: 'Service web', detail: ips.webService, in: ['gateway', 'service'] },
    { ...at('web0'), icon: 'pod', name: 'Pod web', detail: ips.web[0], in: ['service', 'dns', 'types', 'pods', 'policy'] },
    { ...at('web1'), icon: 'pod', name: 'Pod web', detail: ips.web[1], in: ['service', 'dns', 'types', 'pods', 'policy'] },
    { ...at('web2'), icon: 'pod', name: 'Pod web', detail: ips.web[2], in: ['service', 'dns', 'types', 'pods', 'policy'] },
    { ...at('dns'), icon: 'dns', name: 'DNS', detail: ips.dns, in: ['dns'] },
    { ...at('dbService'), icon: 'svc', name: 'Service db', detail: ips.dbService, in: ['types', 'policy'] },
    { ...at('gate'), icon: 'netpol', name: 'NetworkPolicy', detail: 'allows web', in: ['policy'] },
    { ...at('db'), icon: 'pod', name: 'Pod db', detail: ips.db, in: ['policy'] },
    { ...at('test'), icon: 'pod', name: 'Pod test', detail: ips.test, in: ['policy'] },
  ];
}

const wide: CityLayout = {
  name: 'wide',
  // The cluster border is the right edge of the drawing, so it lines up with the page.
  width: 897,
  height: 690,
  cluster: box(110, 4, 786, 682, 26),
  clusterLabel: [134, 664],
  nodes: [
    { d: box(396, 16, 212, 276), name: 'Node 1', label: [414, 276] },
    {
      d: 'M414 346H870A18 18 0 0 1 888 364V658A18 18 0 0 1 870 676H640A18 18 0 0 1 622 658V545A18 18 0 0 0 616.7 532.3L590 505.3A18 18 0 0 0 577.3 500H414A18 18 0 0 1 396 482V364A18 18 0 0 1 414 346Z',
      name: 'Node 2',
      label: [414, 484],
    },
  ],
  plates: [
    { district: 'service', box: [232, 152, 116, 98] },
    { district: 'dns', box: [762, 42, 116, 98] },
    { district: 'types', box: [712, 276, 162, 62] },
    { district: 'gateway', box: [120, 166, 90, 84] },
    { district: 'policy', box: [604, 424, 164, 66] },
  ],
  badges: { pods: [414, 34], service: [340, 242], dns: [870, 132], types: [874, 338], gateway: [204, 242], policy: [768, 490], cilium: [414, 364], hubble: [700, 26], path: [660, 654] },
  ...build({
    internet: 'M52 520V333L165 220',
    gateway: 'M165 220H290',
    web: ['M290 220H340L450 110H470', 'M290 220H470', 'M290 220V276L444 430H470'],
    network: 'M470 220V430',
    dns: ['M470 105H820', 'M470 215H690L795 110H820', 'M479 430V345L505 319H638L820 137V110'],
    db: ['M470 116H546L740 310', 'M470 225H655L740 310', 'M470 435H615L740 310'],
    policy: 'M740 310V565',
    policyToGate: 'M740 310V422',
    test: 'M832 565V402L740 310',
  }),
  stations: stations({
    internet: [52, 520, 0, 34],
    gateway: [165, 220, 0, -34],
    webService: [290, 220, 0, -42],
    web0: [470, 110, 0, -42],
    web1: [470, 220, 0, -42],
    web2: [470, 430, 72, -26],
    dns: [820, 110, 0, -42],
    dbService: [740, 310, 74, -6],
    gate: [740, 456, -76, 10],
    db: [740, 565, -10, 42],
    test: [832, 565, 0, 42],
  }),
  gate: { x: 740, y: 428, angle: 0 },
};

const medium: CityLayout = {
  name: 'medium',
  width: 560,
  height: 760,
  cluster: 'M136 4H534A22 22 0 0 1 556 26V734A22 22 0 0 1 534 756H26A22 22 0 0 1 4 734V136A22 22 0 0 1 26 114H92A22 22 0 0 0 114 92V26A22 22 0 0 1 136 4Z',
  clusterLabel: [26, 732],
  nodes: [
    { d: box(14, 134, 314, 178), name: 'Node 1', label: [84, 298] },
    { d: box(338, 134, 210, 610), name: 'Node 2', label: [354, 728] },
  ],
  plates: [
    { district: 'service', box: [280, 14, 156, 78] },
    { district: 'dns', box: [16, 424, 98, 96] },
    { district: 'types', box: [172, 398, 154, 80] },
    { district: 'gateway', box: [134, 34, 96, 80] },
    { district: 'policy', box: [344, 570, 106, 94] },
  ],
  badges: { pods: [30, 150], service: [428, 84], dns: [106, 434], types: [318, 470], gateway: [142, 42], policy: [436, 664], cilium: [354, 150], hubble: [470, 26], path: [26, 690] },
  ...build({
    internet: 'M52 60H182',
    gateway: 'M182 60H310',
    web: ['M310 60V100L250 160H92L62 190V230', 'M310 60V100L200 210V230', 'M310 60L460 210V230'],
    network: 'M200 230L246 276H414L460 230',
    dns: ['M57 230V450', 'M195 230V317L62 450', 'M450 230V292L410 332H180L62 450'],
    db: ['M67 230V317L200 450', 'M205 230V445L200 450', 'M460 230V350L360 450H200'],
    policy: 'M200 450V570L270 640H500',
    policyToGate: 'M200 450V570L270 640H358',
    test: 'M500 520H270L200 450',
  }),
  stations: stations({
    internet: [52, 60, 0, 34],
    gateway: [182, 60, 0, 34],
    webService: [310, 60, 72, -20],
    web0: [62, 230, 70, -4],
    web1: [200, 230, 71, -4],
    web2: [460, 230, -71, -4],
    dns: [62, 450, 3, 42],
    dbService: [200, 450, 70, -26],
    gate: [395, 640, 3, -39],
    db: [500, 640, -2, 42],
    test: [500, 520, -2, 42],
  }),
  gate: { x: 364, y: 640, angle: 90 },
};

const phone: CityLayout = {
  name: 'phone',
  width: 360,
  height: 666,
  cluster: box(2, 76, 356, 588, 22),
  clusterLabel: [124, 548],
  nodes: [
    { d: 'M26 240H218A16 16 0 0 1 234 256V349A16 16 0 0 1 218 365H132A16 16 0 0 0 116 381V640A16 16 0 0 1 100 656H26A16 16 0 0 1 10 640V256A16 16 0 0 1 26 240Z', name: 'Node 1', label: [24, 400] },
    { d: box(242, 240, 110, 416, 16), name: 'Node 2', label: [292, 400] },
  ],
  plates: [
    { district: 'service', box: [62, 154, 142, 52] },
    { district: 'dns', box: [256, 112, 98, 92] },
    { district: 'types', box: [126, 426, 108, 92] },
    { district: 'gateway', box: [86, 86, 118, 48] },
    { district: 'policy', box: [124, 562, 160, 76] },
  ],
  badges: { pods: [28, 257], service: [208, 154], dns: [345, 196], types: [228, 434], gateway: [208, 91], policy: [130, 570], cilium: [260, 257], hubble: [24, 98], path: [24, 132] },
  ...build({
    internet: 'M180 34V110',
    gateway: 'M180 110V180',
    web: ['M180 180V196L160 216H80L60 236V290', 'M180 180V290', 'M180 180V196L200 216H275L295 236V290'],
    network: 'M60 290H295',
    dns: [undefined, undefined, 'M305 290V180'],
    db: ['M60 290V330L180 450', 'M180 290V450', 'M300 290V330L180 450'],
    policy: 'M180 450V524L246 590H310',
    policyToGate: 'M180 450V524L225 569',
    test: 'M60 590V570L180 450',
  }),
  stations: stations({
    internet: [180, 34, 60, 0],
    gateway: [180, 110, -54, 0],
    webService: [180, 180, -68, 0],
    web0: [60, 290, 0, 42],
    web1: [180, 290, 0, 42],
    web2: [300, 290, -4, 42],
    dns: [305, 180, 0, -42],
    dbService: [180, 450, 0, 42],
    gate: [262, 590, -79, 24],
    db: [312, 590, -10, 42],
    test: [62, 590, 0, 42],
  }).map((station) => (station.id === 'test' ? { ...station, detail: ips.testOnNode1 } : station)),
  gate: { x: 229, y: 573, angle: -45 },
};

export const layouts = [wide, medium, phone];
