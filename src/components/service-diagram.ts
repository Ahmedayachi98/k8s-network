type PodState = 'ready' | 'gone' | 'starting';

interface Pod {
  state: PodState;
  ip: string;
  group: SVGGElement;
  wire: SVGPathElement;
}

/** One request: first from the client to the Service, then to one Pod. */
interface Trip {
  elapsed: number;
  target: Pod | null;
}

// Times are in milliseconds.
const LEG = 800;
const REST = 350;
const GONE_FOR = 4200;
const STARTING_FOR = 4200;

function find<T extends Element>(root: ParentNode, selector: string): T {
  const element = root.querySelector<T>(selector);
  if (!element) throw new Error(`Diagram is missing ${selector}`);
  return element;
}

export function startDiagram(root: HTMLElement): void {
  const dot = find<SVGCircleElement>(root, '.dot');
  const clientWire = find<SVGPathElement>(root, '[data-wire="client"]');
  const podWires = [...root.querySelectorAll<SVGPathElement>('[data-wire="pod"]')];
  const deleteButton = find<HTMLButtonElement>(root, '[data-delete]');
  const pauseButton = find<HTMLButtonElement>(root, '[data-pause]');
  const status = find<HTMLElement>(root, '[role="status"]');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const pods = [...root.querySelectorAll<SVGGElement>('.pod')].map(
    (group, i): Pod => ({
      state: 'ready',
      ip: find(group, '[data-ip]').textContent ?? '',
      group,
      wire: podWires[i]!,
    }),
  );

  let paused = false;
  let trip: Trip = { elapsed: 0, target: null };
  let replacement: { pod: Pod; elapsed: number } | null = null;
  /** A Pod that just became ready goes first, so the learner sees it get traffic. */
  let showNext: Pod | null = null;
  let nextHost = 24;
  let lastFrame: number | null = null;

  function setPod(pod: Pod, state: PodState): void {
    pod.state = state;
    pod.group.dataset.state = state;
    find(pod.group, '[data-ip]').textContent = pod.ip;
    find(pod.group, '[data-label]').textContent = state === 'ready' ? '✓ Ready' : '… Not ready';
    pod.wire.classList.toggle('off', state !== 'ready');
  }

  function pickReadyPod(): Pod {
    const ready = pods.filter((pod) => pod.state === 'ready');
    const pod = showNext ?? ready[Math.floor(Math.random() * ready.length)]!;
    showNext = null;
    return pod;
  }

  function deletePod(): void {
    if (replacement) return;
    const ready = pods.filter((pod) => pod.state === 'ready');
    const pod = ready[Math.floor(Math.random() * ready.length)]!;
    setPod(pod, 'gone');
    replacement = { pod, elapsed: 0 };
    showNext = null;
    if (trip.target === pod) trip = { elapsed: 0, target: null };
    // aria-disabled keeps keyboard focus on the button.
    deleteButton.setAttribute('aria-disabled', 'true');
    status.textContent = `Pod ${pod.ip} is gone. Traffic goes to the other 2 Pods.${paused ? ' Press Play to continue.' : ''}`;
    draw();
  }

  function advanceReplacement(dt: number): void {
    if (!replacement) return;
    const { pod } = replacement;
    replacement.elapsed += dt;
    if (pod.state === 'gone' && replacement.elapsed >= GONE_FOR) {
      // Keep the subnet part and use a number that was not used before.
      pod.ip = pod.ip.replace(/\d+$/, String(nextHost));
      nextHost = nextHost >= 250 ? 24 : nextHost + 1;
      setPod(pod, 'starting');
      status.textContent = `A new Pod has a new IP: ${pod.ip}. It is not ready, so it gets no traffic yet.`;
    } else if (pod.state === 'starting' && replacement.elapsed >= GONE_FOR + STARTING_FOR) {
      setPod(pod, 'ready');
      showNext = pod;
      replacement = null;
      deleteButton.removeAttribute('aria-disabled');
      status.textContent = `Pod ${pod.ip} is ready. Now it gets traffic too.`;
    }
  }

  function advanceTrip(dt: number): void {
    trip.elapsed += dt;
    if (trip.elapsed >= LEG && !trip.target) trip.target = pickReadyPod();
    if (trip.elapsed >= 2 * LEG + REST) trip = { elapsed: 0, target: null };
  }

  function draw(): void {
    const { elapsed, target } = trip;
    const still = reducedMotion.matches;
    clientWire.classList.toggle('active', still ? target !== null : elapsed < LEG);
    for (const pod of pods) pod.wire.classList.toggle('active', pod === target);

    dot.setAttribute('visibility', still ? 'hidden' : 'visible');
    if (still) return;
    const wire = target ? target.wire : clientWire;
    const progress = Math.min(1, (target ? elapsed - LEG : elapsed) / LEG);
    const point = wire.getPointAtLength(wire.getTotalLength() * progress);
    dot.setAttribute('cx', String(point.x));
    dot.setAttribute('cy', String(point.y));
  }

  function frame(time: number): void {
    // After a hidden tab, continue from the same place instead of jumping.
    const dt = lastFrame === null ? 0 : Math.min(100, time - lastFrame);
    lastFrame = time;
    advanceReplacement(dt);
    advanceTrip(dt);
    draw();
    if (!paused) requestAnimationFrame(frame);
  }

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
  requestAnimationFrame(frame);
}
