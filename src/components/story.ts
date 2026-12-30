import { followSteps } from './lesson-step';
import type { PacketView } from './map/packet';
import { createPacket, placePacket } from './map/packet';

/** One moment of a lesson's story: something that moves, and one sentence about it. */
export interface Moment {
  text: string;
  /** The "data-trip" path to follow. Without it, the moment is only a pause to look. */
  trip?: string;
  /** Only a real packet is orange. A blocked one is red. The others are messages. */
  kind?: 'packet' | 'message' | 'blocked';
  /** How far along its path it gets. A blocked one can stop early. */
  end?: number;
}

export interface Story<M extends Moment> {
  /** The moments of a step, for the choice of the switch, if there is one. */
  moments: (step: number, choice: string) => M[];
  /** Steps that show the switch. */
  switchIn: number[];
  /** Update the drawings for this moment. */
  show: (moment: M, maps: SVGSVGElement[]) => void;
  onStep?: (step: number) => void;
}

// Times are in milliseconds.
const RIDE = { message: 1300, blocked: 1300, packet: 3000 };
const REST = 900;
/** A moment without a trip. */
const LOOK = 1900;

export function find<T extends Element>(root: ParentNode, selector: string): T {
  const element = root.querySelector<T>(selector);
  if (!element) throw new Error(`The drawing is missing ${selector}`);
  return element;
}

/** Plays the moments of the step on screen, one after another. It starts again with each step. */
export function startStory<M extends Moment>(root: HTMLElement, story: Story<M>): void {
  const maps = [...root.querySelectorAll<SVGSVGElement>('[data-map]')];
  const status = find<HTMLElement>(root, '[data-status]');
  const pauseButton = find<HTMLButtonElement>(root, '[data-pause]');
  const replayButton = find<HTMLButtonElement>(root, '[data-replay]');
  const modes = find<HTMLFieldSetElement>(root, '[data-modes]');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  let step = 0;
  let index = 0;
  let paused = false;
  let elapsed = 0;
  let lastFrame: number | null = null;
  let travellers: PacketView[] = [];

  const moments = () => story.moments(step, find<HTMLInputElement>(modes, ':checked').value);
  const rideTime = () => RIDE[moments()[index]!.kind ?? 'message'];

  function draw(): void {
    // With reduced motion, messages and packets stand still, half way.
    const time = reducedMotion.matches ? 0.5 : Math.min(1, elapsed / rideTime());
    const eased = time < 0.5 ? 2 * time * time : 1 - 2 * (1 - time) * (1 - time);
    for (const traveller of travellers) placePacket(traveller, eased * (moments()[index]!.end ?? 1));
  }

  function showMoment(next: number): void {
    index = next;
    const moment = moments()[index]!;
    story.show(moment, maps);
    for (const { group } of travellers) group.remove();
    travellers = maps.flatMap((map) => {
      const route = moment.trip && map.querySelector<SVGPathElement>(`[data-trip="${moment.trip}"]`);
      return route ? [createPacket(route, find(map, '[data-packets]'))] : [];
    });
    for (const { group } of travellers) group.classList.add(moment.kind ?? 'message');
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
    modes.hidden = !story.switchIn.includes(step);
    replayButton.hidden = modes.hidden && moments().length === 1;
    story.onStep?.(step);
    start();
  });
  requestAnimationFrame(frame);
}
