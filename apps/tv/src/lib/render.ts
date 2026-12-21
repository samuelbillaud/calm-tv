/** A stretch of time the main thread or the screen was stuck, from the start of the page. */
export interface LongTask {
  at: number;
  ms: number;
}

/** A frame interval, from the frame before it. */
export type LateFrame = LongTask;

/** A frame interval past this is a visible stutter: two frames or more at 60 Hz. */
const LATE_MS = 30;

/**
 * The long tasks and late frames, each tagged with the start-up step it fell in (the last mark
 * before it), and the total time lost per step: where the intro's frames go.
 */
export function summarizeRender(
  tasks: readonly LongTask[],
  frames: readonly LateFrame[],
  boot: Partial<Record<string, number>>,
) {
  const marks = Object.entries(boot).filter(
    (entry): entry is [string, number] => entry[1] !== undefined,
  );

  // `filter` gave a new array: sorting it in place is fine (`toSorted` needs Chrome 110).
  // eslint-disable-next-line unicorn/no-array-sort
  marks.sort((a, b) => a[1] - b[1]);
  const stepAt = (at: number) => {
    let step = 'before';

    for (const [name, time] of marks) {
      if (time <= at) {
        step = name;
      }
    }

    return step;
  };
  const late = frames.filter((frame) => frame.ms > LATE_MS);
  const lostByStep: Record<string, number> = {};

  for (const frame of late) {
    const step = stepAt(frame.at);

    lostByStep[step] = (lostByStep[step] ?? 0) + Math.round(frame.ms - 1000 / 60);
  }

  // How long each step took since the one before: the marks made inside one long task tell what it
  // is made of.
  const took: Record<string, number> = {};

  marks.forEach(([name, time], index) => {
    took[name] = time - (marks[index - 1]?.[1] ?? 0);
  });

  return {
    marks: Object.fromEntries(marks),
    took,
    longTasks: tasks.map(({ at, ms }) => ({ at, ms, after: stepAt(at) })),
    lateFrames: late.map(({ at, ms }) => ({ at, ms, after: stepAt(at) })),
    lostByStep,
  };
}
