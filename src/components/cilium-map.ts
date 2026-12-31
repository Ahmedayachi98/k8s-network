import type { SceneMoment } from './scenes';
import { showScene } from './scenes';
import { startStory } from './story';

/** From the range that Cilium gives to Pods by default. */
const ips = { old: '10.244.1.14', new: '10.244.1.57' };

const node = (text: string, when: string, more: Partial<SceneMoment> = {}): SceneMoment => ({
  scene: 'node', lit: 'web api', text, when: `${when.includes('proxied') ? '' : 'direct'} ${when}`, ...more,
});
const packet = { trip: 'road', kind: 'packet' } as const;
const identity = (text: string, ip: string, more: Partial<SceneMoment> = {}) =>
  node(text, 'programs identity web-ip', { words: { ip }, ...more });

const get = [node('GET /products: Envoy reads the request. The rule allows it.', 'programs proxied http is-get', { trip: 'envoy', kind: 'packet' })];
const remove = [
  node('DELETE /products: the request also goes to Envoy.', 'programs proxied http is-delete', { trip: 'denied', kind: 'packet' }),
  node('No rule allows it. Envoy answers 403. The request never reaches api.', 'programs proxied http is-delete answer-403', { trip: 'refuse', kind: 'blocked' }),
];

const choices: Record<string, SceneMoment[]> = {
  proxy: [node('kube-proxy wrote rules in the kernel. They change the Service address to a Pod address.', 'address kube-proxy', packet)],
  cilium: [node('Cilium: eBPF programs look in their table. They also find a Pod address.', 'programs address by-cilium', packet)],
  get,
  delete: remove,
};

const story: SceneMoment[][] = [
  [node('Every packet from web goes through the kernel of the node.', '', packet)],
  [
    node('An eBPF program is small. The kernel checks it before it runs.', 'verifier programs'),
    node('Then it runs on the road of the packet, inside the kernel.', 'programs', packet),
  ],
  [
    node('The Cilium agent runs on each node. It loads the eBPF programs.', 'programs agent loading', { trip: 'load', also: { trip: 'load-right', kind: 'message' } }),
    node('The packet goes through the programs, not through the agent.', 'programs agent', packet),
  ],
  [],
  [
    identity('The rule says app=web. It does not say an IP.', ips.old, packet),
    identity('The Pod web is replaced. It has a new IP, but the same label.', ips.new),
    identity('Same label, same identity. The rule still works.', ips.new, packet),
  ],
  [],
  [
    { scene: 'choose', lit: 'wins', text: 'Cilium can do more than connect Pods.' },
    { scene: 'choose', lit: 'costs', text: 'But you must learn it, run it and update it.' },
  ],
  [
    { scene: 'nodes', lit: '', when: 'not-ready', text: 'Without a CNI plugin, the nodes are NotReady.' },
    { scene: 'nodes', lit: '', when: 'is-ready', text: 'After you install Cilium, they are Ready.' },
    ...get,
    ...remove,
  ],
];

export function startCiliumMap(root: HTMLElement): void {
  startStory<SceneMoment>(root, {
    moments: (step, choice) => choices[choice] ?? story[step]!,
    switchIn: { 3: 'service', 5: 'method' },
    show: showScene,
  });
}
