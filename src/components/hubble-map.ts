import { flowParts } from '../data/flow';
import type { SceneMoment } from './scenes';
import { showScene } from './scenes';
import { startStory } from './story';

const city = (text: string, lit: string, when: string, more: Partial<SceneMoment> = {}): SceneMoment => ({ scene: 'city', text, lit, when, ...more });
const toApi = city('web → api: forwarded.', 'api pod-web pod-api', 'light seen-api', { trip: 'web-api', kind: 'packet' });
const toDb = city('web → db: forwarded.', 'db pod-web pod-db', 'light seen-api seen-db', { trip: 'web-db', kind: 'packet' });
const dropped = city('test → db: dropped.', 'test pod-test pod-db', 'light seen-api seen-db seen-test', { trip: 'test-db', kind: 'blocked', end: 0.72 });
const why = city('The reason: no rule allows test → db. The policy denied it.', 'test pod-test pod-db', 'light seen-test reason', { trip: 'test-db', kind: 'blocked', end: 0.72 });

const line = flowParts.map(({ id, say }): SceneMoment => ({ scene: 'line', lit: id, text: say }));

const story: SceneMoment[][] = [
  [city('A request fails. In the dark, you do not see why.', '', 'dark')],
  [city('Hubble turns on the light.', 'api db test pod-web pod-api pod-db pod-test', 'light'), toApi, toDb, dropped],
  [
    { scene: 'parts', lit: 'node-1 node-2', text: 'Hubble works inside the Cilium agent, on each node. Each one knows only its own node.' },
    { scene: 'parts', lit: 'node-1 node-2 collect relay', trip: 'up-1', also: { trip: 'up-2', kind: 'message' }, text: 'Hubble Relay collects the flows of all nodes.' },
    { scene: 'parts', lit: 'relay tools', text: 'You read them with the CLI, or on a map in the UI.' },
  ],
  line,
  [dropped, why],
  [
    { scene: 'limits', lit: 'needs', text: 'Hubble works only with Cilium.' },
    { scene: 'limits', lit: 'recent', text: 'It is not a full history.' },
    { scene: 'limits', lit: 'http', text: 'Details of HTTP need extra setup.' },
  ],
  [toDb, why],
];

export function startHubbleMap(root: HTMLElement): void {
  startStory<SceneMoment>(root, {
    // In the flow line, one choice shows one part. "All" shows them one after another.
    moments: (step, choice) => (choice && choice !== 'all' ? line.filter(({ lit }) => lit === choice) : story[step]!),
    switchIn: { 3: 'part' },
    show: showScene,
  });
}
