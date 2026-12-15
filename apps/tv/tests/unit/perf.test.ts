import { describe, expect, it } from 'vitest';

import { describePerf } from '../../scripts/report.ts';
import { PERF_SCENARIOS, PERF_VARIANTS, perfPlan, summarizePerf } from '../../src/lib/perf.ts';

const at60 = Array.from({ length: 60 }, () => 1000 / 60);
const at30 = Array.from({ length: 30 }, () => 1000 / 30);

describe('perfPlan', () => {
  it('plays every variant and scenario once per repeat, all variants before repeating', () => {
    const plan = perfPlan(2);
    const variants = Object.keys(PERF_VARIANTS);

    expect(plan).toHaveLength(2 * variants.length * PERF_SCENARIOS.length);
    expect(plan.slice(0, plan.length / 2)).toEqual(plan.slice(plan.length / 2));
    expect(new Set(plan.map((run) => run.variant))).toEqual(new Set(variants));
  });

  it("only adds declarations that win over the app's own", () => {
    expect(PERF_VARIANTS.normal).toBe('');
    for (const css of Object.values(PERF_VARIANTS)) {
      const declarations = [...css.matchAll(/\{([^}]*)\}/g)].map((match) => match[1]?.trim());

      for (const declaration of declarations) {
        expect(declaration).toMatch(/^([a-z-]+: [^;]+ !important;\s*)+$/);
      }
    }
  });
});

describe('summarizePerf', () => {
  it('puts the repeats of a variant and scenario together', () => {
    const result = summarizePerf([
      { variant: 'normal', scenario: 'row', intervals: at30 },
      { variant: 'normal', scenario: 'row', intervals: at30 },
      { variant: 'noEffects', scenario: 'row', intervals: at60 },
    ]);

    expect(result.normal?.row?.frames).toEqual({ frames: 60, fps: 30, dropped: 0.5 });
    expect(result.normal?.row?.p95Ms).toBeCloseTo(33.3, 1);
    expect(result.noEffects?.row?.frames).toEqual({ frames: 60, fps: 60, dropped: 0 });
  });

  it('says when a run had no frame', () => {
    expect(summarizePerf([{ variant: 'normal', scenario: 'launchpad', intervals: [] }])).toEqual({
      normal: { launchpad: { frames: null, p95Ms: null } },
    });
  });
});

describe('describePerf', () => {
  it('shows one line per variant', () => {
    const text = describePerf({
      seconds: 90,
      results: summarizePerf([
        { variant: 'normal', scenario: 'row', intervals: at30 },
        { variant: 'noEffects', scenario: 'row', intervals: at60 },
      ]),
      skipped: [],
    });

    expect(text.split('\n')).toEqual([
      'perf (90 s):',
      '  normal           row: 30 fps, 50 % dropped, p95 33.3 ms',
      '  noEffects        row: 60 fps, 0 % dropped, p95 16.7 ms',
    ]);
  });

  it('shows an error as it came', () => {
    expect(describePerf('Error: boom')).toBe('perf: "Error: boom"');
  });
});
