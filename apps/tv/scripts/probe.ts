/**
 * What `pnpm tv:probe` asks the TV, and how the answers are read (pure: no device, no file).
 *
 * Step 1 of docs/home-button.md: know the TV, and what its developer shell allows, before anything
 * is changed. Every probe only READS: tests/unit/probe.test.ts rejects any command that could write.
 * The exact shell commands are a first guess, to be confirmed on real firmware: a probe that is
 * refused or missing is reported as such, it never stops the others.
 */

export interface Probe {
  id: string;
  /** Arguments after `sdb -s <device>`. */
  args: readonly string[];
  /** What the answer tells. */
  why: string;
}

export const HOME_KEY = 'db/appfw/home_appid';
export const STARTUP_KEY = 'db/appfw/startup_appid';

export const PROBES: readonly Probe[] = [
  {
    id: 'capability',
    args: ['capability'],
    why: 'What sdb allows on this TV (secure protocol, root, …).',
  },
  {
    id: 'user',
    args: ['shell', 'id'],
    why: 'Whether the developer shell is open, and as which user.',
  },
  { id: 'kernel', args: ['shell', 'uname', '-a'], why: 'Kernel and architecture.' },
  {
    id: 'release',
    args: ['shell', 'cat', '/etc/tizen-release'],
    why: 'Tizen version, as the system reports it.',
  },
  {
    id: 'vconftool',
    args: ['shell', 'which', 'vconftool'],
    why: 'Whether vconftool, which reads the system settings, is there.',
  },
  {
    id: 'buxton2ctl',
    args: ['shell', 'which', 'buxton2ctl'],
    why: 'Whether buxton2ctl, the newer settings tool, is there.',
  },
  {
    id: 'home',
    args: ['shell', 'vconftool', 'get', HOME_KEY],
    why: 'The app opened by the Home button (the value to back up before any change).',
  },
  {
    id: 'startup',
    args: ['shell', 'vconftool', 'get', STARTUP_KEY],
    why: 'The app opened when the TV turns on.',
  },
];

export type Outcome = 'ok' | 'refused' | 'missing' | 'error';

export interface RawResult {
  /** Exit code, `null` when the command did not finish. */
  status: number | null;
  stdout: string;
  stderr: string;
  timedOut: boolean;
}

export interface ProbeResult {
  probe: Probe;
  outcome: Outcome;
  output: string;
}

// sdb often exits with 0 even when the TV refused: the text decides.
const REFUSED =
  /\bclosed\b|permission denied|not (?:allowed|permitted)|unauthori[sz]ed|secure protocol|access denied/i;
const MISSING = /not found|no such file|unknown command|no such key|invalid key/i;

export function classify(raw: RawResult): Outcome {
  const text = `${raw.stdout}\n${raw.stderr}`;

  if (raw.timedOut) {
    return 'error';
  }
  if (REFUSED.test(text)) {
    return 'refused';
  }
  if (MISSING.test(text)) {
    return 'missing';
  }

  return raw.status === 0 && raw.stdout.trim() !== '' ? 'ok' : 'error';
}

export function toResult(probe: Probe, raw: RawResult): ProbeResult {
  const output = raw.timedOut ? 'No answer (timeout).' : `${raw.stdout}${raw.stderr}`.trim();

  return { probe, outcome: classify(raw), output };
}

export interface Verdict {
  shellOpen: boolean;
  /** The current Home app setting, when it could be read: the backup of step 2. */
  home: string | null;
  startup: string | null;
  conclusion: string;
}

export function verdict(results: readonly ProbeResult[]): Verdict {
  const find = (id: string) => results.find((result) => result.probe.id === id);
  const value = (id: string) => {
    const result = find(id);

    return result?.outcome === 'ok' ? result.output : null;
  };
  const shellOpen = find('user')?.outcome === 'ok';
  const home = value('home');
  const startup = value('startup');
  let conclusion: string;

  if (home !== null) {
    conclusion =
      'The Home setting can be read. Keep this report: it is the backup of step 2. ' +
      'Next, step 3: prove that the value can be restored, before anything is redirected.';
  } else if (shellOpen) {
    conclusion =
      'The shell is open, but the Home setting could not be read this way: the tool or the key ' +
      'may differ on this firmware. Please share this report in an issue (without identifiers).';
  } else {
    conclusion =
      'This TV does not open its developer shell: the Home button cannot be redirected without ' +
      'exploits, so Calm TV stays an ordinary app here (see docs/home-button.md, "Meanwhile").';
  }

  return { shellOpen, home, startup, conclusion };
}

const MAX_OUTPUT = 2000;

const MARK: Record<Outcome, string> = {
  ok: '✓',
  refused: '✗ refused',
  missing: '– missing',
  error: '✗ error',
};

export function formatReport(
  results: readonly ProbeResult[],
  info: { date: Date; version: string },
): string {
  const { shellOpen, home, startup, conclusion } = verdict(results);
  const lines = [
    '# Calm TV · TV probe',
    '',
    `${info.date.toISOString()} · Calm TV ${info.version} · read only: nothing was changed on the TV.`,
    '',
    '> May contain identifiers of the TV (serial number, DUID): remove them before sharing.',
    '',
    '## Verdict',
    '',
    `- Developer shell: ${shellOpen ? 'open' : 'closed'}`,
    `- Home app (\`${HOME_KEY}\`): ${home === null ? 'not readable' : `\`${home}\``}`,
    `- Start-up app (\`${STARTUP_KEY}\`): ${startup === null ? 'not readable' : `\`${startup}\``}`,
    '',
    conclusion,
    '',
    '## Probes',
    '',
    '| Probe | Result | What it tells |',
    '| --- | --- | --- |',
    ...results.map(({ probe, outcome }) => `| ${probe.id} | ${MARK[outcome]} | ${probe.why} |`),
  ];

  for (const { probe, output } of results) {
    const shown =
      output.length > MAX_OUTPUT ? `${output.slice(0, MAX_OUTPUT)}\n… (truncated)` : output;

    lines.push(
      '',
      `### ${probe.id}`,
      '',
      `\`sdb ${probe.args.join(' ')}\``,
      '',
      '```',
      shown || '(no output)',
      '```',
    );
  }

  return `${lines.join('\n')}\n`;
}

/** One line per probe, for the terminal. */
export function summaryLine({ probe, outcome }: ProbeResult): string {
  return `${MARK[outcome].padEnd(10)} ${probe.id.padEnd(11)} ${probe.why}`;
}

/** The TV as `sdb devices` lists it: `sdb -s` takes its serial, `tizen --target` its name. */
export interface SdbDevice {
  /** First column, e.g. `192.168.1.20:26101`. */
  serial: string;
  /** Last column, e.g. `QE55Q80C`. */
  name: string;
}

/** The device at this IP in the output of `sdb devices`, or `null` if it is not listed. */
export function sdbDevice(devices: string, ip: string): SdbDevice | null {
  for (const line of devices.split('\n')) {
    const columns = line.trim().split(/\s+/);
    const serial = columns[0] ?? '';

    if (serial === ip || serial.startsWith(`${ip}:`)) {
      return { serial, name: columns.at(-1) ?? serial };
    }
  }

  return null;
}
