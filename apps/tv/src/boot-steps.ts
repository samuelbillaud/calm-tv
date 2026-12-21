/**
 * Report builds only: finer start-up marks than the metrics' own (`src/metrics.ts`), to tell what
 * one long task of the start is made of. In a normal build, `bootStep` is empty and the marks are
 * never made.
 */

const PREFIX = 'calm-tv:step:';

export function bootStep(name: string): void {
  if (import.meta.env.VITE_REPORT_URL) {
    performance.mark(`${PREFIX}${name}`);
  }
}

/** Every step marked so far, by name: milliseconds since the page started. */
export function bootSteps(): Record<string, number> {
  const steps: Record<string, number> = {};

  for (const mark of performance.getEntriesByType('mark')) {
    if (mark.name.startsWith(PREFIX)) {
      steps[mark.name.slice(PREFIX.length)] = Math.round(mark.startTime);
    }
  }

  return steps;
}
