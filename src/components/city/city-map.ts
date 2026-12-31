import type { PacketView } from '../map/packet';
import { createPacket, placePacket } from '../map/packet';

type PodState = 'ready' | 'closed' | 'opening';

interface Trip {
  id: number;
  route: string;
  /** The web Pod this trip uses, or null for the test Pod. */
  web: number | null;
  elapsed: number;
}

// Times are in milliseconds.
const DURATION: Record<string, number> = { in: 3600, dns: 1700, db: 2700, test: 2600 };
const NEW_REQUEST_EVERY = 1050;
const TEST_EVERY = 5200;
const BLOCKED_FOR = 1100;
const CLOSED_FOR = 4500;
const OPENING_FOR = 3500;
/** The "ready" message stays this long before normal traffic messages return. */
const READY_NEWS_FOR = 3500;

const newsText: Record<PodState, string> = { closed: 'deleted', opening: 'starting', ready: 'ready' };

const districtOf: Record<string, string[]> = { in: ['gateway', 'service'], dns: ['dns'], db: ['types', 'policy'], test: ['policy'] };

/** Lessons about the whole city light up more than one district. */
const everything = ['pods', 'service', 'dns', 'types', 'gateway', 'policy'];
const lights: Record<string, string[]> = { cilium: ['pods', 'cilium'], hubble: [...everything, 'hubble'], path: [...everything, 'path'] };
const isLit = (districts: string[], lit: string | null) => lit !== null && districts.some((name) => (lights[lit] ?? [lit]).includes(name));

function find<T extends Element>(root: ParentNode, selector: string): T {
  const element = root.querySelector<T>(selector);
  if (!element) throw new Error(`City map is missing ${selector}`);
  return element;
}

export function startCity(root: HTMLElement): void {
  const map = find<HTMLElement>(root, '[data-map]');
  const liveMaps = [...map.querySelectorAll<SVGSVGElement>('[data-live]')];
  const feed = [...root.querySelectorAll<HTMLElement>('[data-feed] li')];
  const announcer = find<HTMLElement>(root, '[role="status"]');
  const deleteButton = find<HTMLButtonElement>(root, '[data-delete]');
  const pauseButton = find<HTMLButtonElement>(root, '[data-pause]');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const pods = [...liveMaps[0]!.querySelectorAll('[data-pod]')].map((pod) => ({
    ip: find(pod, '[data-detail]').textContent ?? '',
    state: 'ready' as PodState,
  }));

  let paused = false;
  let quiet = true;
  let trips: Trip[] = [];
  let lastId = 0;
  let sinceRequest = 0;
  let sinceTest = 2600;
  let blockedFor = 0;
  let works: { pod: number; elapsed: number } | null = null;
  /** A Pod that just became ready gets the next request, so the visitor sees it work. */
  let justOpened: number | null = null;
  let nextHost = 24;
  let lastFrame: number | null = null;
  const views = new Map<number, PacketView & { map: SVGSVGElement }>();
  const kind = (trip: Trip) => trip.route.split('-')[0]!;
  const visibleMap = () => liveMaps.find((live) => live.getClientRects().length > 0);

  /* ---------- What happens in the cluster ---------- */

  function send(route: string, web: number | null): void {
    if (!liveMaps[0]!.querySelector(`[data-route="${route}"]`) && !visibleMap()?.querySelector(`[data-route="${route}"]`)) return;
    trips.push({ id: ++lastId, route, web, elapsed: 0 });
  }

  function sendRequest(): void {
    const ready = pods.flatMap((pod, i) => (pod.state === 'ready' ? [i] : []));
    const web = justOpened ?? ready[Math.floor(Math.random() * ready.length)]!;
    justOpened = null;
    send(`in-${web}`, web);
  }

  function arrive(trip: Trip): void {
    const { web } = trip;
    if (web === null) return;
    if (kind(trip) === 'in') {
      pulse(`web${web}`);
      report('packet', pods[web]!.ip, 'got a request');
      // Look up the name "db" first, if this Pod has a DNS line on the map.
      const lookup = visibleMap()?.querySelector(`[data-route="dns-${web}"]`);
      send(lookup ? `dns-${web}` : `db-${web}`, web);
    } else if (kind(trip) === 'dns') {
      pulse('dns');
      report('packet', pods[web]!.ip, 'looked up db');
      send(`db-${web}`, web);
    } else {
      pulse('db');
      report('packet', pods[web]!.ip, 'reached db');
    }
  }

  function setGate(blocked: boolean): void {
    for (const live of liveMaps) find<SVGGElement>(live, '[data-gate]').dataset.state = blocked ? 'blocked' : 'open';
  }

  function setPod(index: number, state: PodState): void {
    const pod = pods[index]!;
    pod.state = state;
    for (const live of liveMaps) {
      const station = find<SVGGElement>(live, `[data-pod="${index}"]`);
      station.dataset.state = state;
      find(station, '[data-detail]').textContent = pod.ip;
    }
    for (const track of map.querySelectorAll(`[data-web="${index}"]`)) track.classList.toggle('closed', state !== 'ready');
    report(state, pod.ip, newsText[state]);
  }

  function deletePod(): void {
    if (works) return;
    const ready = pods.flatMap((pod, i) => (pod.state === 'ready' ? [i] : []));
    const index = ready[Math.floor(Math.random() * ready.length)]!;
    // From here until the new Pod is ready, Departures only tells this story.
    for (const line of feed) {
      line.dataset.type = 'empty';
      find(line, 'b').textContent = find(line, 'span').textContent = '';
    }
    works = { pod: index, elapsed: 0 };
    setPod(index, 'closed');
    justOpened = null;
    trips = trips.filter((trip) => trip.web !== index);
    // aria-disabled keeps keyboard focus on the button.
    deleteButton.setAttribute('aria-disabled', 'true');
    announcer.textContent = `Pod ${pods[index]!.ip} is deleted. Packets go to the other 2 web Pods.${paused ? ' The map is paused.' : ''}`;
    draw();
  }

  function advanceWorks(dt: number): void {
    if (!works) return;
    works.elapsed += dt;
    const pod = pods[works.pod]!;
    if (pod.state === 'closed' && works.elapsed >= CLOSED_FOR) {
      pod.ip = pod.ip.replace(/\d+$/, String(nextHost));
      nextHost = nextHost >= 99 ? 24 : nextHost + 1;
      setPod(works.pod, 'opening');
      announcer.textContent = `A new Pod has a new IP, ${pod.ip}. It is not ready yet.`;
    } else if (pod.state === 'opening' && works.elapsed >= CLOSED_FOR + OPENING_FOR) {
      setPod(works.pod, 'ready');
      justOpened = works.pod;
      announcer.textContent = `Pod ${pod.ip} is ready and can get packets.`;
    } else if (works.elapsed >= CLOSED_FOR + OPENING_FOR + READY_NEWS_FOR) {
      works = null;
      deleteButton.removeAttribute('aria-disabled');
    }
  }

  function advance(dt: number): void {
    advanceWorks(dt);
    sinceRequest += dt;
    if (sinceRequest >= NEW_REQUEST_EVERY) {
      sinceRequest = 0;
      sendRequest();
    }
    sinceTest += dt;
    if (sinceTest >= TEST_EVERY) {
      sinceTest = 0;
      send('test', null);
    }
    if (blockedFor > 0 && (blockedFor -= dt) <= 0) setGate(false);

    const moving = trips;
    trips = [];
    for (const trip of moving) {
      const duration = DURATION[kind(trip)]!;
      const before = trip.elapsed;
      trip.elapsed += dt;
      const stopped = trip.web === null;
      if (stopped && before < duration && trip.elapsed >= duration) {
        blockedFor = BLOCKED_FOR;
        setGate(true);
        report('blocked', 'test to db', 'blocked');
      }
      if (trip.elapsed < duration + (stopped ? BLOCKED_FOR : 0)) trips.push(trip);
      else arrive(trip);
    }
  }

  /* ---------- What the visitor sees ---------- */

  function report(type: string, subject: string, text: string): void {
    if (works && (type === 'packet' || type === 'blocked')) return;
    for (let i = feed.length - 1; i > 0; i--) {
      feed[i]!.innerHTML = feed[i - 1]!.innerHTML;
      feed[i]!.dataset.type = feed[i - 1]!.dataset.type;
    }
    const newest = feed[0]!;
    newest.dataset.type = type;
    find(newest, 'b').textContent = subject;
    find(newest, 'span').textContent = text;
  }

  function pulse(station: string): void {
    if (quiet || reducedMotion.matches) return;
    visibleMap()
      ?.querySelector(`[data-station="${station}"] .pulse`)
      ?.animate(
        [
          { opacity: 0.9, transform: 'scale(1)' },
          { opacity: 0, transform: 'scale(1.9)' },
        ],
        { duration: 550, easing: 'ease-out' },
      );
  }

  function draw(): void {
    const live = visibleMap();
    if (!live) return;
    const shown = reducedMotion.matches ? stillTrips() : trips;
    const ids = new Set(shown.map((trip) => trip.id));
    for (const [id, view] of views) {
      if (ids.has(id) && view.map === live) continue;
      view.group.remove();
      views.delete(id);
    }
    for (const trip of shown) {
      let view = views.get(trip.id);
      if (!view) {
        const route = live.querySelector<SVGPathElement>(`[data-route="${trip.route}"]`);
        if (!route) continue;
        view = { map: live, ...createPacket(route, find(live, '[data-packets]')) };
        view.group.classList.toggle('lit', isLit(districtOf[kind(trip)]!, map.dataset.lit ?? null));
        views.set(trip.id, view);
      }
      const progress = Math.min(1, trip.elapsed / DURATION[kind(trip)]!);
      placePacket(view, progress, trip.web === null ? 2 : undefined);
      view.group.classList.toggle('blocked', trip.web === null && progress === 1);
    }
  }

  /** With reduced motion, packets wait at fixed places and only the Pods change. */
  function stillTrips(): Trip[] {
    const ready = pods.flatMap((pod, i) => (pod.state === 'ready' ? [i] : []));
    const still: Trip[] = ready.map((web) => ({ id: -1 - web, route: `in-${web}`, web, elapsed: DURATION.in! }));
    still.push({ id: -4, route: 'test', web: null, elapsed: DURATION.test! });
    return still;
  }

  function frame(time: number): void {
    // After a hidden tab, continue from the same place instead of jumping.
    const dt = lastFrame === null ? 0 : Math.min(100, time - lastFrame);
    lastFrame = time;
    if (paused) return;
    if (reducedMotion.matches) advanceWorks(dt);
    else advance(dt);
    draw();
    requestAnimationFrame(frame);
  }

  /* ---------- Districts ---------- */

  const hits = [...map.querySelectorAll<SVGGElement>('[data-hit]')];
  const cards = [...root.querySelectorAll<HTMLElement>('[data-card]')];
  let pinned: string | null = null;

  function light(district: string | null): void {
    if (district) map.dataset.lit = district;
    else delete map.dataset.lit;
    for (const part of map.querySelectorAll<SVGElement>('[data-in]')) {
      part.classList.toggle('lit', isLit(part.dataset.in!.split(' '), district));
    }
    for (const trip of trips) {
      views.get(trip.id)?.group.classList.toggle('lit', isLit(districtOf[kind(trip)]!, district));
    }
    for (const card of cards) card.classList.toggle('shown', card.dataset.card === (district ?? 'none'));
  }

  function pin(district: string | null): void {
    pinned = district;
    for (const hit of hits) hit.setAttribute('aria-pressed', String(hit.dataset.hit === district));
    light(district);
  }

  for (const hit of hits) {
    const district = hit.dataset.hit!;
    hit.addEventListener('pointerenter', (event) => event.pointerType === 'mouse' && light(district));
    hit.addEventListener('pointerleave', (event) => event.pointerType === 'mouse' && light(pinned));
    hit.addEventListener('focus', () => hit.matches(':focus-visible') && light(district));
    hit.addEventListener('blur', () => light(pinned));
    hit.addEventListener('click', () => pin(pinned === district ? null : district));
    hit.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      pin(pinned === district ? null : district);
    });
  }
  root.addEventListener('keydown', (event) => event.key === 'Escape' && pin(null));

  /* ---------- Start ---------- */

  deleteButton.addEventListener('click', deletePod);
  pauseButton.addEventListener('click', () => {
    paused = !paused;
    pauseButton.textContent = paused ? 'Play' : 'Pause';
    if (!paused) {
      lastFrame = null;
      requestAnimationFrame(frame);
    }
  });
  reducedMotion.addEventListener('change', draw);
  // A paused map must still draw its packets after the layout changes.
  window.addEventListener('resize', draw);

  // Begin with a busy city instead of an empty one.
  for (let i = 0; i < 140; i++) advance(50);
  quiet = false;
  requestAnimationFrame(frame);
}
