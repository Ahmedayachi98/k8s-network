import { at } from './cni-layouts';
import type { Moment as StoryMoment } from './story';
import { find, startStory } from './story';

/** A moment also says which parts are lit. */
interface Moment extends StoryMoment {
  at: number;
}

const packet: Moment = { at: at.packet, trip: 'road', kind: 'packet', text: 'The packet can now leave the Pod, through the cable.' };

const story: Moment[][] = [
  [{ at: 1, text: 'A new Pod is waiting. It has no network yet.' }],
  [{ at: 2, trip: '2', text: 'The kubelet on this node sees the new Pod through the API.' }],
  [{ at: 3, trip: '3', text: 'The kubelet asks the container runtime to create the Pod.' }],
  [{ at: 4, trip: '4', text: 'The runtime creates the Pod’s network namespace: an empty room.' }],
  [
    { at: at.callPlugin, trip: '5a', text: 'The runtime calls the CNI plugin.' },
    { at: at.install, trip: '5b', text: 'The plugin installs the cable.' },
    { at: at.vethPair, text: 'It creates a veth pair, like a virtual network cable.' },
    { at: at.eth0, text: 'One end becomes eth0 inside the Pod.' },
    { at: at.otherEnd, text: 'The other end stays on the node.' },
    { at: at.ipAndRoutes, text: 'It gives eth0 an IP address and adds routes.' },
  ],
  [
    { at: at.result, trip: 'result', text: 'The plugin returns the result, with the Pod IP, to the runtime.' },
    { at: at.ready, trip: 'ready', text: 'The runtime tells the kubelet that the network is ready.' },
    { at: at.startApp, trip: '3', text: 'The kubelet asks the runtime to start the app container.' },
    { at: at.runApp, trip: 'run', text: 'The runtime starts the app container.' },
    packet,
  ],
  [{ ...packet, text: 'Every plugin gives Pods a network, but not in the same way.' }],
  [{ ...packet, text: 'You can find these parts on your practice cluster.' }],
];
const withoutCni: Moment[] = [
  { at: at.callPlugin, trip: '5a', kind: 'blocked', end: 0.6, text: 'Without CNI, the path stops here. The Pod has no IP and cannot start normally.' },
];

export function startCniMap(root: HTMLElement): void {
  const realLife = find<HTMLElement>(root, '[data-real-life]');

  startStory<Moment>(root, {
    moments: (step, choice) => (step === 5 && choice === 'without' ? withoutCni : story[step]!),
    switchIn: [5],
    // The wide and the tall drawing do the same thing. CSS shows one of them.
    show(moment, maps) {
      for (const map of maps) {
        map.dataset.now = String(moment.at);
        map.toggleAttribute('data-without', moment.kind === 'blocked');
      }
      for (const part of root.querySelectorAll<SVGElement>('[data-from]')) {
        const from = Number(part.dataset.from);
        const until = Number(part.dataset.until ?? Infinity);
        const now = moment.at === from || moment.at === Number(part.dataset.again);
        part.dataset.state = moment.at > until ? 'gone' : now ? 'now' : moment.at < from ? 'later' : 'done';
      }
    },
    onStep: (step) => (realLife.hidden = step !== 5),
  });
}
