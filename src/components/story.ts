import { followSteps } from './lesson-step';
import type { PacketView } from './map/packet';
import { createPacket, placePacket } from './map/packet';

type Kind = 'packet' | 'message' | 'blocked';

/** One moment of a lesson's story: something that moves, and one sentence about it. */
export interface Moment {
  text: string;
  /** The "data-trip" path to follow. Without it, the moment is only a pause to look. */
  trip?: string;
  /** Only a real packet is orange. A blocked one is red. The others are messages. */
  kind?: Kind;
  /** How far along its path it gets. A blocked one can stop early. */
  end?: number;
  /** Something else that moves at the same time. */
  also?: { trip: string; kind: Kind };
  /** Many small packets, one after another. Each one follows its own "data-trip" path. This never stops. */
  stream?: string[];
}

export interface Story<M extends Moment> {
  /** The moments of a step, for the choice of the switch, if there is one. */
  moments: (step: number, choice: string) => M[];
  /** Steps that show the switch. With several switches, the name of the one for each step. */
  switchIn: number[] | Record<number, string>;
  /** Update the drawings for this moment. */
  show: (moment: M, maps: SVGSVGElement[]) => void;
  onStep?: (step: number) => void;
}

// Times are in milliseconds.
const RIDE = { message: 1300, blocked: 1300, packet: 3000 };
const REST = 900;
/** A moment without a trip. */
const LOOK = 1900;
/** The small packets of a stream: how long each one travels, and the time between two of them. */
const STREAM = { ride: 2300, gap: 170 };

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
  const switches = [...root.querySelectorAll<HTMLElement>('[data-modes]')];
  const switchOf = (step: number) =>
    Array.isArray(story.switchIn)
      ? switches.find(() => (story.switchIn as number[]).includes(step))
      : switches.find(({ dataset }) => dataset.modes === (story.switchIn as Record<number, string>)[step]);
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  let step = 0;
  let index = 0;
  let paused = false;
  let elapsed = 0;
  let lastFrame: number | null = null;
  let travellers: PacketView[] = [];

  const moments = () => story.moments(step, switchOf(step)?.querySelector<HTMLInputElement>(':checked, [type="range"]')?.value ?? '');
  const rideTime = () => RIDE[moments()[index]!.kind ?? 'message'];

  /** The packets of a stream follow each other. With reduced motion they stand still, spread over their roads. */
  function drawStream(count: number): void {
    travellers.forEach((traveller, i) => {
      const place = i % count;
      const time = elapsed - place * STREAM.gap;
      const progress = reducedMotion.matches ? (place + 0.5) / count : (time % (count * STREAM.gap)) / STREAM.ride;
      const visible = reducedMotion.matches || (time >= 0 && progress <= 1);
      traveller.group.setAttribute('visibility', visible ? 'visible' : 'hidden');
      if (visible) placePacket(traveller, progress);
    });
  }

  function draw(): void {
    const { stream } = moments()[index]!;
    if (stream) return drawStream(stream.length);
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
    const trips = moment.stream
      ? moment.stream.map((trip) => ({ trip, kind: 'small' }))
      : [...(moment.trip ? [{ trip: moment.trip, kind: moment.kind ?? 'message' }] : []), ...(moment.also ? [moment.also] : [])];
    travellers = maps.flatMap((map) =>
      trips.map(({ trip, kind }) => {
        const traveller = createPacket(find(map, `[data-trip="${trip}"]`), find(map, '[data-packets]'));
        traveller.group.classList.add(kind);
        return traveller;
      }),
    );
    status.textContent = moment.text;
    elapsed = 0;
    draw();
  }

  function start(): void {
    // While paused, show how the step ends, with its message half way.
    showMoment(paused ? moments().length - 1 : 0);
    if (!paused) return;
    elapsed = moments()[index]!.stream ? 2 * STREAM.ride : rideTime() / 2;
    draw();
  }

  function frame(time: number): void {
    // After a hidden tab, continue from the same place instead of jumping.
    const dt = lastFrame === null ? 0 : Math.min(100, time - lastFrame);
    lastFrame = time;
    if (paused) return;
    elapsed += dt;
    const { trip, stream } = moments()[index]!;
    const last = index === moments().length - 1;
    if (!stream && elapsed >= (trip ? rideTime() + (last ? REST : REST / 3) : LOOK)) {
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
  // A slider sends "input" while it moves.
  for (const item of switches) item.addEventListener('input', start);
  // A drawing can change its own story, for example after an answer in a game.
  root.addEventListener('storychange', start);
  reducedMotion.addEventListener('change', draw);
  followSteps(root, (change) => {
    step = change.step;
    const shown = switchOf(step);
    for (const item of switches) item.hidden = item !== shown;
    for (const note of root.querySelectorAll<HTMLElement>('[data-note]')) note.hidden = Number(note.dataset.note) !== step + 1;
    replayButton.hidden = !shown && moments().length === 1;
    story.onStep?.(step);
    start();
  });
  requestAnimationFrame(frame);
}
