import type { PacketView } from './map/packet';
import { createPacket, placePacket } from './map/packet';

type StopState = 'ready' | 'closed' | 'opening';

interface Stop {
  ip: string;
  state: StopState;
}

// Times are in milliseconds.
const RIDE = 2600;
const REST = 500;
const CLOSED_FOR = 4500;
const OPENING_FOR = 3500;

const mapLabels: Record<StopState, string> = { ready: 'Ready', closed: 'Deleted', opening: 'Not ready' };

function find<T extends Element>(root: ParentNode, selector: string): T {
  const element = root.querySelector<T>(selector);
  if (!element) throw new Error(`Service map is missing ${selector}`);
  return element;
}

/** Runs the map and the buttons inside `root`. */
export function startServiceMap(root: HTMLElement): void {
  const map = find<HTMLElement>(root, '.panel');
  const announcer = find<HTMLElement>(root, '[role="status"]');
  const closeButton = find<HTMLButtonElement>(root, '[data-close]');
  const pauseButton = find<HTMLButtonElement>(root, '[data-pause]');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const stops: Stop[] = [...map.querySelectorAll('[data-pod] [data-detail]')].map((label) => ({
    ip: label.textContent ?? '',
    state: 'ready',
  }));

  let paused = false;
  let ride = { stop: 0, elapsed: 0 };
  let packet: { stop: number; view: PacketView } | null = null;
  let works: { stop: number; elapsed: number } | null = null;
  /** A station that just opened gets the first packet, so the visitor sees it work. */
  let justOpened: number | null = null;
  let nextHost = 24;
  let lastFrame: number | null = null;

  function randomReadyStop(): number {
    const ready = stops.flatMap((stop, i) => (stop.state === 'ready' ? [i] : []));
    return ready[Math.floor(Math.random() * ready.length)]!;
  }

  function startRide(): void {
    ride = { stop: justOpened ?? randomReadyStop(), elapsed: 0 };
    justOpened = null;
  }

  function setStop(index: number, state: StopState): void {
    const stop = stops[index]!;
    stop.state = state;
    const pod = find<SVGGElement>(map, `[data-pod="${index}"]`);
    pod.dataset.state = state;
    find(pod, '[data-detail]').textContent = stop.ip;
    find(map, `[data-label="${index}"]`).textContent = mapLabels[state];
    for (const track of map.querySelectorAll(`[data-track="${index}"]`)) track.classList.toggle('closed', state !== 'ready');
  }

  function closeStation(): void {
    if (works) return;
    const index = randomReadyStop();
    setStop(index, 'closed');
    works = { stop: index, elapsed: 0 };
    justOpened = null;
    if (ride.stop === index) startRide();
    // aria-disabled keeps keyboard focus on the button.
    closeButton.setAttribute('aria-disabled', 'true');
    announcer.textContent = `Pod ${stops[index]!.ip} is deleted. Packets go to the other 2 Pods.${paused ? ' The map is paused.' : ''}`;
    draw();
  }

  function advanceWorks(dt: number): void {
    if (!works) return;
    works.elapsed += dt;
    const stop = stops[works.stop]!;
    if (stop.state === 'closed' && works.elapsed >= CLOSED_FOR) {
      stop.ip = stop.ip.replace(/\d+$/, String(nextHost));
      nextHost = nextHost >= 250 ? 24 : nextHost + 1;
      setStop(works.stop, 'opening');
      announcer.textContent = `A new Pod has a new IP, ${stop.ip}. It is not ready yet.`;
    } else if (stop.state === 'opening' && works.elapsed >= CLOSED_FOR + OPENING_FOR) {
      setStop(works.stop, 'ready');
      justOpened = works.stop;
      works = null;
      closeButton.removeAttribute('aria-disabled');
      announcer.textContent = `Pod ${stop.ip} is ready and can get packets.`;
    }
  }

  function draw(): void {
    // With reduced motion the packet does not travel. It waits next to its station.
    const time = reducedMotion.matches ? 1 : Math.min(1, ride.elapsed / RIDE);
    const eased = time < 0.5 ? 2 * time * time : 1 - 2 * (1 - time) * (1 - time);
    if (packet?.stop !== ride.stop) {
      packet?.view.group.remove();
      const route = find<SVGPathElement>(map, `[data-route="${ride.stop}"]`);
      packet = { stop: ride.stop, view: createPacket(route, find(map, '[data-packets]')) };
    }
    placePacket(packet.view, eased);
  }

  function frame(time: number): void {
    // After a hidden tab, continue from the same place instead of jumping.
    const dt = lastFrame === null ? 0 : Math.min(100, time - lastFrame);
    lastFrame = time;
    if (paused) return;
    advanceWorks(dt);
    ride.elapsed += dt;
    if (ride.elapsed >= RIDE + REST) startRide();
    draw();
    requestAnimationFrame(frame);
  }

  closeButton.addEventListener('click', closeStation);
  pauseButton.addEventListener('click', () => {
    paused = !paused;
    pauseButton.textContent = paused ? 'Play' : 'Pause';
    if (!paused) {
      lastFrame = null;
      requestAnimationFrame(frame);
    }
  });
  reducedMotion.addEventListener('change', draw);

  startRide();
  requestAnimationFrame(frame);
}
