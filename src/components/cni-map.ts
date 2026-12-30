import { at } from './cni-layouts';
import { followSteps } from './lesson-step';
import type { PacketView } from './map/packet';
import { createPacket, placePacket } from './map/packet';

/** One moment of the story: which parts are lit, what moves, and one sentence about it. */
interface Moment {
  at: number;
  /** The id of the trip that a message makes. */
  trip?: string;
  /** The real packet is orange. Other trips are messages. */
  packet?: boolean;
  text: string;
}

// Times are in milliseconds.
const RIDE = 1300;
const PACKET_RIDE = 3000;
const REST = 900;
/** A moment without a trip. */
const LOOK = 1900;

const packet: Moment = { at: at.packet, trip: 'road', packet: true, text: 'The packet can now leave the Pod, through the cable.' };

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
  { at: at.callPlugin, trip: '5a', text: 'Without CNI, the path stops here. The Pod has no IP and cannot start normally.' },
];

function find<T extends Element>(root: ParentNode, selector: string): T {
  const element = root.querySelector<T>(selector);
  if (!element) throw new Error(`CNI map is missing ${selector}`);
  return element;
}

export function startCniMap(root: HTMLElement): void {
  // The wide and the tall drawing do the same thing. CSS shows one of them.
  const maps = [...root.querySelectorAll<SVGSVGElement>('[data-map]')];
  const status = find<HTMLElement>(root, '[data-status]');
  const pauseButton = find<HTMLButtonElement>(root, '[data-pause]');
  const replayButton = find<HTMLButtonElement>(root, '[data-replay]');
  const realLife = find<HTMLElement>(root, '[data-real-life]');
  const modes = find<HTMLFieldSetElement>(root, '[data-modes]');
  const without = find<HTMLInputElement>(modes, '[value="without"]');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  let step = 0;
  let index = 0;
  let paused = false;
  let elapsed = 0;
  let lastFrame: number | null = null;
  let travellers: PacketView[] = [];

  const stopped = () => step === 5 && without.checked;
  const moments = () => (stopped() ? withoutCni : story[step]!);
  const rideTime = () => (moments()[index]!.packet ? PACKET_RIDE : RIDE);

  function draw(): void {
    // With reduced motion, messages and packets stand still, half way.
    const time = reducedMotion.matches ? 0.5 : Math.min(1, elapsed / rideTime());
    const eased = time < 0.5 ? 2 * time * time : 1 - 2 * (1 - time) * (1 - time);
    for (const traveller of travellers) placePacket(traveller, stopped() ? eased * 0.6 : eased);
  }

  function showMoment(next: number): void {
    index = next;
    const moment = moments()[index]!;
    for (const map of maps) {
      map.dataset.now = String(moment.at);
      map.toggleAttribute('data-without', stopped());
    }
    for (const part of root.querySelectorAll<SVGElement>('[data-from]')) {
      const from = Number(part.dataset.from);
      const until = Number(part.dataset.until ?? Infinity);
      const now = moment.at === from || moment.at === Number(part.dataset.again);
      part.dataset.state = moment.at > until ? 'gone' : now ? 'now' : moment.at < from ? 'later' : 'done';
    }
    for (const { group } of travellers) group.remove();
    travellers = moment.trip
      ? maps.map((map) => createPacket(find(map, `[data-trip="${moment.trip}"]`), find(map, '[data-packets]')))
      : [];
    for (const { group } of travellers) {
      group.classList.toggle('message', !moment.packet && !stopped());
      group.classList.toggle('blocked', stopped());
    }
    status.textContent = moment.text;
    elapsed = 0;
    draw();
  }

  function start(): void {
    // While paused, show how the step ends, with its message half way.
    showMoment(paused ? moments().length - 1 : 0);
    if (!paused) return;
    elapsed = rideTime() / 2;
    draw();
  }

  function frame(time: number): void {
    // After a hidden tab, continue from the same place instead of jumping.
    const dt = lastFrame === null ? 0 : Math.min(100, time - lastFrame);
    lastFrame = time;
    if (paused) return;
    elapsed += dt;
    const { trip } = moments()[index]!;
    const last = index === moments().length - 1;
    if (elapsed >= (trip ? rideTime() + (last ? REST : REST / 3) : LOOK)) {
      if (last) elapsed = 0;
      else showMoment(index + 1);
    }
    draw();
    requestAnimationFrame(frame);
  }

  function setPaused(value: boolean): void {
    if (paused === value) return;
    paused = value;
    pauseButton.textContent = paused ? 'Play' : 'Pause';
    if (paused) return;
    lastFrame = null;
    requestAnimationFrame(frame);
  }

  pauseButton.addEventListener('click', () => setPaused(!paused));
  replayButton.addEventListener('click', () => {
    setPaused(false);
    start();
  });
  modes.addEventListener('change', start);
  reducedMotion.addEventListener('change', draw);
  followSteps(root, (change) => {
    step = change.step;
    replayButton.hidden = story[step]!.length === 1;
    modes.hidden = step !== 5;
    realLife.hidden = step !== 5;
    start();
  });
  requestAnimationFrame(frame);
}
