import type { SceneMoment } from './scenes';
import { showScene } from './scenes';
import { startStory } from './story';

const parts = (lit: string, text: string, more: Partial<SceneMoment> = {}): SceneMoment => ({
  scene: 'parts', lit, text, words: { ask: 'shop.example.com/' }, ...more,
});
const road = 'ask way gateway class route';
const toWeb = (text: string) => parts(`${road} web`, text, { trip: 'web', kind: 'packet', when: 'rule-web' });
const toApi = (text: string) =>
  parts(`${road} api`, text, { trip: 'api', kind: 'packet', when: 'rule-api', words: { ask: 'shop.example.com/api' } });
const role = (lit: string, text: string): SceneMoment => ({ scene: 'roles', lit, text });
const planes = (lit: string, trip: string, text: string, kind: 'message' | 'packet' = 'message'): SceneMoment => ({ scene: 'planes', lit, trip, kind, text });
const same = (when: string, text: string): SceneMoment => ({ scene: 'compare', lit: 'left', when, text });

const story: SceneMoment[][] = [
  [
    { scene: 'one', lit: 'everything', when: 'class rules', text: 'With Ingress, one object holds everything.' },
    { scene: 'one', lit: 'everything hard', when: 'extra', text: 'More features need annotations. They are different for each controller.' },
    parts('gateway class route', 'Gateway API changes this one entrance into three separate parts.'),
  ],
  [parts('class', 'GatewayClass says which controller does the work.')],
  [parts('ask way gateway', 'The Gateway is the entrance. It opens port 80 for HTTP.', { trip: 'arrive', kind: 'packet' })],
  [toWeb('HTTPRoute: the path “/” goes to the Service web.'), toApi('The path “/api” goes to the Service api.')],
  [
    role('provider', 'The infrastructure provider manages the GatewayClass.'),
    role('operator', 'The cluster operator manages the Gateway.'),
    role('developer', 'The app developer manages the HTTPRoute.'),
  ],
  [
    planes('objects control', 'reads', 'The control plane reads the objects.'),
    planes('control sets data', 'sets', 'It gives the rules to the data plane.'),
    planes('data', 'packet', 'The data plane carries the packets. They do not go through the control plane.', 'packet'),
  ],
  [
    same('class', 'The class: which controller does the work.'),
    same('host', 'The host name is the same.'),
    same('web', '“/” leads to web, on both sides.'),
    same('api', '“/api” leads to api, on both sides.'),
  ],
  [toWeb('In “Try it”, you build these three parts and send a request.'), toApi('And “/api” goes to api.')],
];

export function startGatewayMap(root: HTMLElement): void {
  startStory<SceneMoment>(root, { moments: (step) => story[step]!, switchIn: [], show: showScene });
}
