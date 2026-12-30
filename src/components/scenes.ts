import type { Moment } from './story';

/** A moment of a drawing with several scenes. Names are separated by spaces. */
export interface SceneMoment extends Moment {
  scene: string;
  /** The parts ("data-part") that are bright. The others are dim. */
  lit: string;
  /** Parts that exist only in some moments ("data-when"). */
  when?: string;
  /** Words on the drawing that change ("data-text"). */
  words?: Record<string, string>;
}

const names = (list = '') => list.split(' ');

export function showScene(moment: SceneMoment, maps: SVGSVGElement[]): void {
  for (const map of maps) {
    // The legend explains only what is in this drawing.
    for (const legend of map.closest('figure')!.querySelectorAll<HTMLElement>('[data-legend]')) {
      legend.hidden = !names(legend.dataset.legend).includes(moment.scene);
    }
    const scenes = [...map.querySelectorAll<SVGElement>('[data-scene]')];
    const current = scenes.findIndex((scene) => scene.dataset.scene === moment.scene);
    scenes.forEach((scene, i) => {
      scene.toggleAttribute('data-on', i === current);
      scene.toggleAttribute('data-behind', i < current);
    });
    const toggle = (kind: 'part' | 'when', attribute: string, wanted: string[]) => {
      for (const element of map.querySelectorAll<SVGElement>(`[data-${kind}]`)) {
        element.toggleAttribute(attribute, names(element.dataset[kind]).some((name) => wanted.includes(name)));
      }
    };
    toggle('part', 'data-lit', names(moment.lit));
    toggle('when', 'data-on', names(moment.when));
    for (const [name, text] of Object.entries(moment.words ?? {})) {
      for (const element of map.querySelectorAll(`[data-text="${name}"]`)) element.textContent = text;
    }
  }
}
