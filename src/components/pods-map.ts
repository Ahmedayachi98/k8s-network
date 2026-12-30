import { followSteps } from './lesson-step';
import type { PacketView } from './map/packet';
import { createPacket, placePacket } from './map/packet';
import { levelOfStep } from './pods-levels';

type Message = 'same' | 'bridge' | 'overlay' | 'direct' | 'nodes';

/** What the packet looks like at one moment of its trip. */
interface Moment {
  /** From 0, the start of the trip, to 1, the end. */
  progress: number;
  /** The label with the IPs of the packet, between the nodes. */
  tag: boolean;
  /** The second packet around it. */
  wrapped: boolean;
}

// Times are in milliseconds.
const ZOOM = 1000;
const FADE = 200;
const REST = 500;
const SHORT_RIDE = 2600;
/** Seconds are easy to follow only if the packet stops where the box appears and disappears. */
const LONG_RIDE = { toBorder: 1300, stop: 1200, crossing: 2600, toPod: 600 };
const LONG = LONG_RIDE.toBorder + LONG_RIDE.crossing + LONG_RIDE.toPod + 2 * LONG_RIDE.stop;
/** Where the packet leaves Node 1 and where it enters Node 2, in the drawing. */
const BORDERS = [238, 326] as const;
/** createPacket keeps this much of the trip empty at the start and at the end. */
const START = 16;
const END = 23;

function find<T extends Element>(root: ParentNode, selector: string): T {
  const element = root.querySelector<T>(selector);
  if (!element) throw new Error(`Pod map is missing ${selector}`);
  return element;
}

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/** The progress at which the trip first passes a height in the drawing. */
function progressAt(trip: SVGPathElement, y: number): number {
  const total = trip.getTotalLength();
  let length = 0;
  while (length < total && trip.getPointAtLength(length).y < y) length += 1;
  return clamp((length - START) / (total - START - END), 0, 1);
}

export function startPodsMap(root: HTMLElement): void {
  const world = find<SVGGElement>(root, '[data-world]');
  const tag = find<SVGGElement>(root, '[data-tag]');
  const wrap = find<SVGGElement>(root, '[data-wrap]');
  const innerPods = find<SVGGElement>(root, '[data-inner="pods"]');
  const innerNodes = find<SVGGElement>(root, '[data-inner="nodes"]');
  const message = find<HTMLElement>(root, '[data-messages]');
  const pauseButton = find<HTMLButtonElement>(root, '[data-pause]');
  const modes = find<HTMLFieldSetElement>(root, '[data-modes]');
  const trips = [...root.querySelectorAll<SVGPathElement>('[data-trip]')];
  const cameras: string[] = JSON.parse(world.dataset.cameras!);
  const messages: Record<Message, string> = JSON.parse(message.dataset.messages!);
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const [leaves, enters] = BORDERS.map((y) => progressAt(trips[2]!, y)) as [number, number];

  let step = 0;
  let overlay = true;
  let paused = false;
  let packet: PacketView | undefined;
  let elapsed = 0;
  let lastFrame: number | null = null;
  let fade: Animation | undefined;

  const rideTime = () => (step === 2 || step === 4 ? LONG : SHORT_RIDE);

  function moment(time: number): Moment {
    if (step !== 2 && step !== 4) {
      const part = time / SHORT_RIDE;
      return { progress: part < 0.5 ? 2 * part * part : 1 - 2 * (1 - part) * (1 - part), tag: step === 3, wrapped: false };
    }
    const { toBorder, stop, crossing, toPod } = LONG_RIDE;
    const wraps = step === 2 && overlay;
    const leftAt = toBorder + stop;
    const arrivedAt = leftAt + crossing;
    if (time < toBorder) return { progress: leaves * (time / toBorder), tag: false, wrapped: false };
    if (time < leftAt) return { progress: leaves, tag: true, wrapped: wraps && time > toBorder + stop / 2 };
    if (time < arrivedAt) return { progress: leaves + (enters - leaves) * ((time - leftAt) / crossing), tag: true, wrapped: wraps };
    if (time < arrivedAt + stop) return { progress: enters, tag: true, wrapped: wraps && time < arrivedAt + stop / 2 };
    return { progress: enters + (1 - enters) * ((time - arrivedAt - stop) / toPod), tag: false, wrapped: false };
  }

  function draw(): void {
    if (!packet) return;
    // With reduced motion the packet stands still, half way.
    const { progress, tag: tagged, wrapped } = moment(reducedMotion.matches ? rideTime() / 2 : clamp(elapsed, 0, rideTime()));
    placePacket(packet, progress);
    const visible = tagged && elapsed >= 0;
    tag.setAttribute('visibility', visible ? 'visible' : 'hidden');
    // Also while hidden, so an old box never shows on the next trip.
    wrap.classList.toggle('on', visible && wrapped);
    if (!visible) return;
    const trip = trips[step === 3 ? 3 : 2]!;
    const point = trip.getPointAtLength(START + (trip.getTotalLength() - START - END) * progress);
    // The label is wider than the road, so it stays inside the picture.
    tag.setAttribute('transform', `translate(${clamp(point.x, 116, 262).toFixed(1)} ${clamp(point.y, 266, 302).toFixed(1)})`);
    innerPods.style.display = step === 3 ? 'none' : '';
    innerNodes.style.display = step === 3 ? '' : 'none';
  }

  function say(): void {
    const crossing: Message = overlay && step === 2 ? 'overlay' : 'direct';
    message.textContent = messages[(['same', 'bridge', crossing, 'nodes', crossing] as const)[step]!];
  }

  function restart(wait: number): void {
    // While paused, a new packet waits half way, where it is easy to see.
    if (paused) elapsed = rideTime() / 2;
    else elapsed = reducedMotion.matches ? 0 : -wait;
  }

  function apply(): void {
    world.dataset.step = String(step);
    world.style.transform = cameras[step]!;
    packet?.group.remove();
    // Step 5 shows the road of step 3 again.
    packet = createPacket(trips[step === 4 ? 2 : step]!, find(world, `[data-packets="${levelOfStep[step]}"]`));
    draw();
  }

  function show(next: number, animate: boolean): void {
    const zooms = levelOfStep[next] !== levelOfStep[step];
    step = next;
    modes.hidden = step !== 2;
    say();
    fade?.cancel();
    restart(animate ? (zooms ? ZOOM : ZOOM / 2) : 0);
    if (animate && reducedMotion.matches) {
      fade = world.animate({ opacity: [1, 0] }, { duration: FADE, fill: 'forwards' });
      fade.onfinish = () => {
        apply();
        fade = world.animate({ opacity: [0, 1] }, FADE);
      };
      return;
    }
    world.style.setProperty('--arrive', animate ? (zooms ? '0.9s' : '0.4s') : '0s');
    world.classList.toggle('still', !animate);
    apply();
    if (!animate) {
      world.getBoundingClientRect();
      world.classList.remove('still');
    }
  }

  function frame(time: number): void {
    // After a hidden tab, continue from the same place instead of jumping.
    const dt = lastFrame === null ? 0 : Math.min(100, time - lastFrame);
    lastFrame = time;
    if (paused) return;
    elapsed += dt;
    if (elapsed >= rideTime() + REST) elapsed = 0;
    draw();
    requestAnimationFrame(frame);
  }

  modes.addEventListener('change', (event) => {
    overlay = (event.target as HTMLInputElement).value === 'overlay';
    say();
    restart(0);
    draw();
  });
  pauseButton.addEventListener('click', () => {
    paused = !paused;
    pauseButton.textContent = paused ? 'Play' : 'Pause';
    if (!paused) {
      lastFrame = null;
      requestAnimationFrame(frame);
    }
  });
  reducedMotion.addEventListener('change', draw);
  // The browser can restore the last choice after a reload.
  overlay = find<HTMLInputElement>(modes, '[value="overlay"]').checked;
  followSteps(root, (change) => show(change.step, change.moved));
  requestAnimationFrame(frame);
}
