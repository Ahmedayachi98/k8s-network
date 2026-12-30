import type { SceneMoment } from './scenes';
import { showScene } from './scenes';
import { startStory } from './story';

/** From ranges that are reserved for examples. */
export const balancerIps = ['203.0.113.10', '203.0.113.11', '203.0.113.12'];

const many = (app: string, text: string): SceneMoment => ({ scene: 'many', trip: `many-${app}`, kind: 'packet', lit: app, text });
const entrance = (moment: Omit<SceneMoment, 'scene'>, ask = 'shop.example.com/'): SceneMoment => ({
  scene: 'entrance', words: { ask }, ...moment, when: `${moment.when ?? ''} controller`,
});
const toWeb = (text: string) => entrance({ trip: 'web', kind: 'packet', lit: 'ask way controller board web', when: 'rule-shop rule-web', text });
const toApi = (text: string) => entrance({ trip: 'api', kind: 'packet', lit: 'ask way controller board api', when: 'rule-shop rule-api', text }, 'shop.example.com/api');
const byHost = (text: string) => entrance({ trip: 'api', kind: 'packet', lit: 'ask way controller board api', when: 'rule-host', text }, 'api.example.com/');
const read = entrance({ trip: 'read', lit: 'controller board read', text: 'The controller reads the rules on the board, and watches for changes.' });

const story: SceneMoment[][] = [
  [
    many('web', 'The app web has its own load balancer and its own address.'),
    many('api', 'The app api has another one.'),
    many('blog', 'Three web apps, three load balancers, three addresses.'),
  ],
  [entrance({ trip: 'arrive', kind: 'packet', lit: 'ask way controller', text: 'All web requests arrive at one place: the Ingress controller.' })],
  [read, toWeb('Then the controller sends the packet to the right Service.')],
  [
    toWeb('The path is “/”. The packet goes to the Service web.'),
    toApi('The path is “/api”. The packet goes to the Service api.'),
    byHost('The host name is api.example.com. This rule also leads to api.'),
  ],
  [toWeb('The controller chooses the Service. The Service leads to the Pods.'), toApi('Ingress and Service work together.')],
  [
    { scene: 'facts', lit: 'api', text: 'The Ingress API is not retired. Your rules still work.' },
    { scene: 'facts', lit: 'retired', text: 'One controller is retired: ingress-nginx.' },
    { scene: 'facts', lit: 'f5', text: 'This one has a similar name, but it is a different product.' },
    { scene: 'facts', lit: 'next', text: 'For new features, Kubernetes recommends Gateway API.' },
  ],
  [toWeb('In “Try it”, you send this request: “/” goes to web.'), toApi('And “/api” goes to api.')],
];
const withoutController: SceneMoment[] = [
  {
    scene: 'entrance', trip: 'stop', kind: 'blocked', lit: 'ask way board', when: 'no-controller', words: { ask: 'shop.example.com/' },
    text: 'The rules exist, but nobody does the work. The packet stops.',
  },
];

export function startIngressMap(root: HTMLElement): void {
  startStory<SceneMoment>(root, {
    moments: (step, choice) => (step === 2 && choice === 'without' ? withoutController : story[step]!),
    switchIn: [2],
    show: showScene,
  });
}
