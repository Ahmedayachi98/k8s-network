/** The lesson layout sends this as a "stepchange" event, so the picture can follow. Steps count from 0. */
export interface StepChange {
  step: number;
  /** False for the first view of the page: nothing should animate. */
  moved: boolean;
}

/** Calls `show` for the step on screen now, and again for each change. It works in any script order. */
export function followSteps(picture: Element, show: (change: StepChange) => void): void {
  const lesson = picture.closest<HTMLElement>('.lesson');
  if (!lesson) throw new Error('The picture is not inside a lesson');
  lesson.addEventListener('stepchange', (event) => show((event as CustomEvent<StepChange>).detail));
  show({ step: Number(lesson.dataset.step ?? 0), moved: false });
}
