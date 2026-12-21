/**
 * What `pnpm tv:report` needs on the computer side (pure: no device, no file, no network).
 *
 * A report build of Calm TV sends what the TV's public web APIs tell (installed apps, running apps,
 * what the TV's local API answers, measures) to a small server on this computer. It is how the TV is
 * studied when its developer shell and remote inspector are closed, without any exploit: the TV only
 * answers our own app, through the APIs any app may call.
 */

import type { NetworkInterfaceInfo } from 'node:os';

/** Port of the receiving server on this computer. */
export const REPORT_PORT = 8765;

/** The TV's local API, asked from the TV itself (see docs/home-button.md). */
export const LOCAL_API_ORIGIN = 'http://127.0.0.1:8001';

/** Largest report accepted, in bytes: a few hundred apps fit well below. */
export const MAX_REPORT_BYTES = 5 * 1024 * 1024;

const INTERNET = '<tizen:privilege name="http://tizen.org/privilege/internet"/>';

/**
 * The manifest of a report build: the normal one, plus the network access the report needs (to this
 * computer, and to the TV's local API). Normal builds never get these.
 */
export function reportManifest(xml: string, reportOrigin: string): string {
  if (!xml.includes('</widget>')) {
    throw new Error('Not a Tizen manifest: </widget> is missing.');
  }
  const additions = [
    '  <!-- Report build only (pnpm tv:report) -->',
    `  ${INTERNET}`,
    `  <access origin="${reportOrigin}" subdomains="false"/>`,
    `  <access origin="${LOCAL_API_ORIGIN}" subdomains="false"/>`,
    '  <tizen:privilege name="http://tizen.org/privilege/filesystem.read"/>',
  ];

  return xml.replace('</widget>', `${additions.join('\n')}\n</widget>`);
}

/**
 * The address of this computer as the TV sees it: the IPv4 address on the TV's network (same first
 * three numbers), or else the first external IPv4 address.
 */
export function hostAddressFor(
  tvIp: string,
  interfaces: Readonly<Record<string, readonly NetworkInterfaceInfo[] | undefined>>,
): string | null {
  const addresses = Object.values(interfaces)
    .flatMap((list) => list ?? [])
    .filter((info) => info.family === 'IPv4' && !info.internal)
    .map((info) => info.address);
  const prefix = tvIp.split('.').slice(0, 3).join('.');

  return addresses.find((address) => address.startsWith(`${prefix}.`)) ?? addresses[0] ?? null;
}

/** File name of a report, e.g. `tv-report-2026-12-15T20-04-11.json`. */
export function reportFileName(date: Date): string {
  return `tv-report-${date.toISOString().slice(0, 19).replace(/:/g, '-')}.json`;
}

/** One step of a report, as a report build sends it (see src/report.ts). */
export interface ReportPart {
  step: string;
  data: unknown;
}

/** The step a report build sent, or `null` if the body is not one. */
export function parsePart(body: string): ReportPart | null {
  let part: unknown;

  try {
    part = JSON.parse(body);
  } catch {
    return null;
  }
  if (typeof part !== 'object' || part === null || !('step' in part) || !('data' in part)) {
    return null;
  }
  const { step, data } = part as { step: unknown; data: unknown };

  return typeof step === 'string' && /^[a-zA-Z]{1,20}$/.test(step) ? { step, data } : null;
}

/** A short line for the terminal about a received step (a small table for "perf"). */
export function describePart({ step, data }: ReportPart): string {
  if (step === 'perf') {
    return describePerf(data);
  }
  if (step === 'bootPerf') {
    return describeBoot(data);
  }
  if (step === 'render') {
    return describeRender(data);
  }
  if (step === 'watcher') {
    return `watcher: ${String(data)}`;
  }
  if (Array.isArray(data)) {
    const shown = data.filter(
      (app: unknown) => typeof app === 'object' && app !== null && 'show' in app && app.show,
    ).length;

    return `${step}: ${data.length} entries (${shown} shown)`;
  }

  return typeof data === 'string' ? `${step}: ${data}` : step;
}

interface PerfCell {
  frames: { fps: number; dropped: number } | null;
  p95Ms: number | null;
}

/** One line per variant: frame rate, dropped frames and slow frames of each scenario. */
export function describePerf(data: unknown): string {
  if (typeof data !== 'object' || data === null || !('results' in data)) {
    return `perf: ${JSON.stringify(data)}`;
  }
  const { results, seconds } = data as {
    results: Record<string, Record<string, PerfCell>>;
    seconds?: number;
  };
  const cell = (result: PerfCell | undefined) =>
    result?.frames
      ? `${result.frames.fps.toFixed(0)} fps, ${(result.frames.dropped * 100).toFixed(0)} % dropped, p95 ${result.p95Ms ?? '?'} ms`
      : 'no frames';
  const lines = Object.entries(results).map(
    ([variant, scenarios]) =>
      `  ${variant.padEnd(16)} ${Object.entries(scenarios)
        .map(([scenario, result]) => `${scenario}: ${cell(result)}`)
        .join(' · ')}`,
  );

  return [`perf (${seconds ?? '?'} s):`, ...lines].join('\n');
}

/** One line per intro variant: dropped frames and when the boot ended. */
export function describeBoot(data: unknown): string {
  if (typeof data !== 'object' || data === null || !('results' in data)) {
    return `bootPerf: ${JSON.stringify(data)}`;
  }
  const { results } = data as {
    results: Record<string, { runs: number; dropped: number; readyMs: number | null }>;
  };

  return [
    'bootPerf:',
    ...Object.entries(results).map(
      ([variant, { runs, dropped, readyMs }]) =>
        `  ${variant.padEnd(16)} ${(dropped * 100).toFixed(0)} % dropped, ready at ${readyMs ?? '?'} ms (${runs} runs)`,
    ),
  ].join('\n');
}

/** The resolution the TV draws at, and the time lost to late frames in each start-up step. */
export function describeRender(data: unknown): string {
  if (typeof data !== 'object' || data === null || !('resolution' in data)) {
    return `render: ${JSON.stringify(data)}`;
  }
  const {
    resolution,
    longTasks,
    lostByStep,
    took = {},
  } = data as {
    resolution: { devicePixelRatio: number; inner: string; screen: string };
    longTasks: { at: number; ms: number; after: string }[];
    lostByStep: Record<string, number>;
    took?: Record<string, number>;
  };
  const tasks = longTasks.map((task) => `${task.ms} ms at ${task.at} (${task.after})`);
  const lost = Object.entries(lostByStep).map(([step, ms]) => `${step} ${ms} ms`);
  const steps = Object.entries(took).map(([step, ms]) => `${step} ${ms}`);

  return [
    `render: ${resolution.inner} at ×${resolution.devicePixelRatio}, screen ${resolution.screen}`,
    `  steps (ms since the one before): ${steps.join(' · ') || 'none'}`,
    `  long tasks: ${tasks.join(' · ') || 'none'}`,
    `  lost to late frames, by step: ${lost.join(' · ') || 'none'}`,
  ].join('\n');
}

/** A list with one more item: `previous` when it is a list, or a new one. */
export function appendTo(previous: unknown, item: unknown): unknown[] {
  return [...(Array.isArray(previous) ? previous : []), item];
}
