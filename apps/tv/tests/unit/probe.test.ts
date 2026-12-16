import { describe, expect, it } from 'vitest';

import {
  type Probe,
  type ProbeResult,
  type RawResult,
  classify,
  formatReport,
  HOME_KEY,
  PROBES,
  sdbDevice,
  toResult,
  verdict,
} from '../../scripts/probe.ts';

/** Shell commands that only read, with the sub-commands allowed for each. */
const READ_ONLY: Record<string, (args: readonly string[]) => boolean> = {
  id: (args) => args.length === 0,
  uname: (args) => args.every((arg) => /^-[a-z]+$/.test(arg)),
  cat: (args) => args.every((arg) => arg.startsWith('/etc/')),
  which: () => true,
  vconftool: (args) => args[0] === 'get',
};

const raw = (fields: Partial<RawResult>): RawResult => ({
  status: 0,
  stdout: '',
  stderr: '',
  timedOut: false,
  ...fields,
});
const probe = (id: string): Probe => PROBES.find((p) => p.id === id) ?? { id, args: [], why: '' };
const result = (id: string, outcome: ProbeResult['outcome'], output = ''): ProbeResult => ({
  probe: probe(id),
  outcome,
  output,
});

describe('probes', () => {
  it('only read: no command can change anything on the TV', () => {
    for (const { args } of PROBES) {
      const [verb, command = '', ...rest] = args;

      expect(args.join(' ')).not.toMatch(/[;&|<>`$\\]/);
      if (verb === 'capability') {
        expect(args).toHaveLength(1);
        continue;
      }
      expect(verb).toBe('shell');
      expect(Object.keys(READ_ONLY)).toContain(command);
      expect(READ_ONLY[command]?.(rest)).toBe(true);
    }
  });

  it('read the Home setting', () => {
    expect(PROBES.some((p) => p.args.includes(HOME_KEY))).toBe(true);
  });

  it('have unique ids', () => {
    expect(new Set(PROBES.map((p) => p.id)).size).toBe(PROBES.length);
  });
});

describe('classify', () => {
  it('reads an answer', () => {
    expect(classify(raw({ stdout: 'uid=5001(owner)' }))).toBe('ok');
  });

  it('spots a refusal, even with exit code 0', () => {
    expect(classify(raw({ stdout: 'error: closed' }))).toBe('refused');
    expect(classify(raw({ status: 1, stderr: 'Permission denied' }))).toBe('refused');
  });

  it('spots a missing tool or key', () => {
    expect(classify(raw({ status: 127, stderr: 'sh: vconftool: not found' }))).toBe('missing');
    expect(classify(raw({ stdout: 'Error: no such key' }))).toBe('missing');
  });

  it('treats silence, failures and timeouts as errors', () => {
    expect(classify(raw({}))).toBe('error');
    expect(classify(raw({ status: 1, stdout: 'something' }))).toBe('error');
    expect(classify(raw({ status: null, timedOut: true, stdout: 'partial' }))).toBe('error');
  });

  it('keeps the output, trimmed', () => {
    expect(toResult(probe('user'), raw({ stdout: ' uid=5001 \n' })).output).toBe('uid=5001');
    expect(toResult(probe('user'), raw({ status: null, timedOut: true })).output).toMatch(
      /timeout/,
    );
  });
});

describe('verdict', () => {
  it('keeps the Home setting as the backup when it can be read', () => {
    const { shellOpen, home, conclusion } = verdict([
      result('user', 'ok', 'uid=5001'),
      result('home', 'ok', 'com.samsung.tv.smarthub'),
    ]);

    expect(shellOpen).toBe(true);
    expect(home).toBe('com.samsung.tv.smarthub');
    expect(conclusion).toMatch(/backup of step 2/);
  });

  it('asks for a report when the shell is open but the setting is not readable', () => {
    const { home, conclusion } = verdict([
      result('user', 'ok', 'uid=5001'),
      result('home', 'missing', 'not found'),
    ]);

    expect(home).toBeNull();
    expect(conclusion).toMatch(/share this report/);
  });

  it('says Calm TV stays an ordinary app when the shell is closed', () => {
    expect(verdict([result('user', 'refused', 'error: closed')]).conclusion).toMatch(
      /stays an ordinary app/,
    );
  });
});

describe('formatReport', () => {
  it('gives the verdict, then every probe with its command and output', () => {
    const report = formatReport(
      [result('user', 'refused', 'error: closed'), result('home', 'error', '')],
      { date: new Date('2026-12-15T10:00:00Z'), version: '0.1.0' },
    );

    expect(report).toContain('2026-12-15T10:00:00.000Z · Calm TV 0.1.0 · read only');
    expect(report).toContain('- Developer shell: closed');
    expect(report).toContain('| user | ✗ refused |');
    expect(report).toContain(`\`sdb shell vconftool get ${HOME_KEY}\``);
    expect(report).toContain('(no output)');
    expect(report).toContain('remove them before sharing');
  });

  it('cuts very long outputs', () => {
    const report = formatReport([result('kernel', 'ok', 'x'.repeat(5000))], {
      date: new Date(0),
      version: '0',
    });

    expect(report).toContain('… (truncated)');
    expect(report.length).toBeLessThan(4000);
  });
});

describe('sdbDevice', () => {
  const devices = [
    'List of devices attached ',
    '192.168.68.52:26101    device          QE50Q68CAUXXC',
    'emulator-26101         device          m-0612-1',
    '',
  ].join('\n');

  it('gives the serial for sdb -s and the name for tizen --target', () => {
    expect(sdbDevice(devices, '192.168.68.52')).toEqual({
      serial: '192.168.68.52:26101',
      name: 'QE50Q68CAUXXC',
    });
  });

  it('never takes another IP that only starts the same', () => {
    expect(sdbDevice('192.168.68.520:26101 device TV', '192.168.68.52')).toBeNull();
  });

  it('says when the TV is not listed', () => {
    expect(sdbDevice(devices, '10.0.0.2')).toBeNull();
  });
});
