import type { SceneMoment } from './scenes';
import { showScene } from './scenes';
import { startStory } from './story';

export const nodePort = 30080;
export const nodeIps = ['192.168.0.11', '192.168.0.12'];
/** From a range that is reserved for examples. */
export const externalIp = '203.0.113.10';
export const partner = 'example.com';

const request = (scene: string, trip: string, lit: string, text: string, when = 'outside-reaches provider'): SceneMoment => ({
  scene, trip, kind: 'packet', lit, when, text,
});
const all = 'outside inside node door service pods balancer beyond';
const throughBalancer = 'outside balancer beyond node door service pods';

const clusterIp: SceneMoment[] = [
  request('inside', 'inside-0', 'inside service pods', 'Client inside uses the cluster IP and reaches the app.'),
  { scene: 'inside', trip: 'inside-stop', kind: 'blocked', lit: 'outside', text: 'Client outside is blocked. The cluster IP works only inside the cluster.' },
];
const nodePorts: SceneMoment[] = [
  request('nodeport', 'nodeport-node1', 'outside node door service pods', `Client outside uses the IP of Node 1 and port ${nodePort}.`),
  request('nodeport', 'nodeport-node2', 'outside node door service pods', 'Node 2 has no Pod of the app, but its port works too.'),
  request('nodeport', 'nodeport-inside', 'inside node service pods', 'Client inside still uses the cluster IP.'),
];
const balancer: SceneMoment[] = [
  request('balancer', 'balancer-node1', throughBalancer, `Client outside uses one address: ${externalIp}.`),
  request('balancer', 'balancer-node2', throughBalancer, 'The load balancer chooses a node. The client does not need any node IP.'),
];
const pending: SceneMoment[] = [
  {
    scene: 'balancer', trip: 'balancer-stop', kind: 'blocked', lit: 'outside balancer', when: 'outside-blocked no-provider',
    text: 'Nobody creates the load balancer, so EXTERNAL-IP stays “pending”.',
  },
];

const story: SceneMoment[][] = [
  clusterIp,
  nodePorts,
  balancer,
  [
    request('balancer', 'balancer-inside', 'inside service pods', 'ClusterIP: one stable IP inside the cluster.'),
    { scene: 'balancer', lit: 'node door service pods', when: 'outside-reaches provider', text: 'NodePort: the same cluster IP, and one port on each node.' },
    request('balancer', 'balancer-node1', all, 'LoadBalancer: the same again, and one external address in front.'),
  ],
  [
    { scene: 'name', trip: 'question', lit: 'question only-name', text: 'Client inside asks DNS for the name partner.' },
    { scene: 'name', trip: 'answer', lit: 'answer only-name', text: `DNS answers with another name: ${partner}.` },
    request('name', 'direct', 'direct partner', `Client inside goes directly to ${partner}.`),
  ],
  balancer,
  nodePorts,
];

export function startTypesMap(root: HTMLElement): void {
  startStory<SceneMoment>(root, {
    moments: (step, choice) => (step === 2 && choice === 'without' ? pending : story[step]!),
    switchIn: [2],
    show: showScene,
  });
}
