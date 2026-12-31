import { stations } from '../data/stations';
import type { SceneMoment } from './scenes';
import { showScene } from './scenes';
import { startStory } from './story';

type Lamp = 'yes' | 'no' | 'unknown';
const ids = stations.map(({ id }) => id);
/** The lamps before "until" are green. "stop" makes the last one red. */
const path = (text: string, until: number, stop: boolean, more: Partial<SceneMoment> = {}): SceneMoment => ({
  scene: 'path',
  text,
  lit: ids.slice(0, until + 1).join(' '),
  when: ids.map((id, i): `${string}-${Lamp}` => `${id}-${i < until ? 'yes' : i === until && stop ? 'no' : 'unknown'}`).join(' '),
  ...more,
});
const symptom = (lit: string, text: string): SceneMoment => ({ scene: 'symptoms', lit, text });
const start = path('Start at the first station. Then go on, one by one.', -1, false, { lit: ids.join(' ') });

const story: SceneMoment[][] = [
  [
    path('Do not guess. Ask at each station: does the packet pass here?', 0, false),
    path('Yes? Go to the next station.', 2, false),
    path('No? Stop here and repair this station.', 2, true),
    path('Then test again, until all lamps are green.', ids.length, false, { trip: 'path', kind: 'packet' }),
  ],
  [
    symptom('name', 'DNS says: I do not know this name.'),
    symptom('refused', 'Something said no at once.'),
    symptom('timeout', 'No answer came back.'),
    symptom('http404', 'A web server answered: I do not know this address.'),
    symptom('http503', 'A web server answered: I cannot do it now.'),
  ],
  [start],
  [path('One question and one command for each station.', ids.length, false)],
  [
    path('Find the first fault. Repair only this one.', 2, true),
    path('Test again. Now you may see the next fault.', 5, true),
  ],
  [{ scene: 'finish', lit: '', text: 'You followed the packet through the whole network.' }],
];

/** What the learner knows in the open case of the game. */
export interface GameChange {
  /** The wrong answers, in order: the packet passes these stations. */
  passed: string[];
  /** The right answer. */
  found?: string;
}

const nameOf = (id: string) => stations.find((station) => station.id === id)!.name;

export function startPathMap(root: HTMLElement): void {
  /** While the game is on, the drawing shows the case of the game. */
  let game: SceneMoment | undefined;
  startStory<SceneMoment>(root, {
    moments: (step) => (step === 2 && game ? [game] : story[step]!),
    switchIn: [],
    show: showScene,
  });
  // The game says which stations are checked. A new case starts with an empty list.
  root.closest('.lesson')?.addEventListener('gamechange', (event) => {
    const { passed, found } = (event as CustomEvent<GameChange>).detail;
    const last = found ?? passed.at(-1);
    game = last === undefined ? undefined : {
      scene: 'path',
      // After the right answer, the stations that are not checked become dim.
      lit: (found ? [...passed, found] : ids).join(' '),
      text: `${nameOf(last)}: the packet ${found ? 'stops' : 'passes'} here.`,
      when: ids.map((id): `${string}-${Lamp}` => `${id}-${id === found ? 'no' : passed.includes(id) ? 'yes' : 'unknown'}`).join(' '),
    };
    root.dispatchEvent(new Event('storychange'));
  });
}
