import type { SceneMoment } from './scenes';
import { showScene } from './scenes';
import { splits, splitText } from './splits';
import { find, startStory } from './story';

const terminate: SceneMoment[] = [
  { scene: 'tls', trip: 'straight', kind: 'packet', lit: '', when: 'terminate', text: 'Terminate: the lock covers client → Gateway. The Gateway opens it.' },
];
const passthrough: SceneMoment[] = [
  { scene: 'tls', trip: 'straight', kind: 'packet', lit: '', when: 'passthrough', text: 'Passthrough: the lock covers client → Pod. The Gateway cannot open it.' },
];

const empty = { s1: 'GET /coffee', s2: '', s3: '', r1: '', r2: '', r3: '', g1: '', g2: '', g3: '' };
const headers = {
  ...empty, s2: 'x-lang: fr', s3: 'x-debug: on',
  r1: 'set x-lang: en', r2: 'add x-shop: blue', r3: 'remove x-debug',
  g1: 'GET /coffee', g2: 'x-lang: en', g3: 'x-shop: blue',
};
const rewriteWords = { ...empty, r1: 'rewrite /coffee → /tea', g1: 'GET /tea' };
const redirectWords = { ...empty, r1: 'redirect /coffee → /tea' };
const filter = (when: string, text: string, words: Record<string, string>, more: Partial<SceneMoment> = {}): SceneMoment => ({
  scene: 'filter', trip: 'filter', kind: 'packet', lit: 'sent rule got', when, text, words, ...more,
});
const rewrite = filter('path', 'Rewrite: “/coffee” arrives as “/tea”. The client does not see it.', rewriteWords);
const redirect: SceneMoment[] = [
  filter('', 'The client asks for “/coffee”.', redirectWords, { trip: 'ask', lit: 'sent rule' }),
  filter('moved', 'The Gateway answers: “302, go to /tea”. Nothing goes to the Pod.', { ...redirectWords, r2: 'answer: 302, go to /tea' }, { trip: 'answer', kind: 'message', lit: 'rule' }),
  filter('second', 'The client sends a second request, to the new address.', { ...redirectWords, s1: 'GET /tea', r1: 'no filter for /tea', g1: 'GET /tea' }),
];

const mirror: SceneMoment[] = [
  { scene: 'mirror', trip: 'left', kind: 'packet', also: { trip: 'right', kind: 'message' }, lit: 'left right', text: 'The request goes to web. A copy goes to web-test.' },
  { scene: 'mirror', trip: 'answer-left', also: { trip: 'answer-right', kind: 'message' }, lit: 'left', when: 'ignored', text: 'Only the answer from web goes to the client.' },
];

/** 20 small packets. Those for web v2 are spread between the others. */
const REQUESTS = 20;
function canary(choice: number): SceneMoment {
  const split = splits[choice]!;
  const share = split[1] / 100;
  const stream = Array.from({ length: REQUESTS }, (_, i) =>
    Math.floor((i + 0.5) * share + 0.5) > Math.floor((i - 0.5) * share + 0.5) ? 'right' : 'left',
  );
  return {
    scene: 'canary', stream, text: `The target: ${splitText(split)}.`,
    lit: `${split[0] ? 'left' : ''} ${split[1] ? 'right' : ''}`,
    words: { left: `${split[0]}%`, right: `${split[1]}%` },
  };
}

const grant: SceneMoment[] = [
  { scene: 'grant', trip: 'door', kind: 'blocked', lit: '', when: 'closed', text: 'The Service is in another namespace. Without permission, the door is closed.' },
  { scene: 'grant', trip: 'open', kind: 'packet', lit: '', when: 'opened', text: 'A ReferenceGrant beside the Service opens the door.' },
];

export function startPracticeMap(root: HTMLElement): void {
  const slider = find<HTMLInputElement>(root, 'input[type="range"]');
  const describe = () => slider.setAttribute('aria-valuetext', splitText(splits[Number(slider.value)]!));
  slider.addEventListener('input', describe);
  describe();

  const story: ((choice: string) => SceneMoment[])[] = [
    () => terminate,
    (choice) => (choice === 'terminate' ? terminate : passthrough),
    () => [
      filter('set', 'Set: the header gets a new value.', headers),
      filter('add', 'Add: a new header goes into the request.', headers),
      filter('remove', 'Remove: this header does not arrive.', headers),
      rewrite,
    ],
    (choice) => (choice === 'rewrite' ? [rewrite] : redirect),
    () => mirror,
    (choice) => [canary(Number(choice))],
    () => grant,
    () => [canary(1)],
  ];
  startStory<SceneMoment>(root, {
    moments: (step, choice) => story[step]!(choice),
    switchIn: { 1: 'tls', 3: 'move', 5: 'split' },
    show: showScene,
  });
}
