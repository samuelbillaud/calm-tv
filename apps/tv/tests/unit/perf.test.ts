import { describe, expect, it } from 'vitest';

import { describeBoot, describePerf } from '../../scripts/report.ts';
import {
  BOOT_VARIANTS,
  bootPlan,
  PERF_SCENARIOS,
  PERF_VARIANTS,
  perfPlan,
  summarizeBoot,
  summarizePerf,
} from '../../src/lib/perf.ts';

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
      { variant: 'noShadow', scenario: 'row', intervals: at60 },
    ]);

    expect(result.normal?.row?.frames).toEqual({ frames: 60, fps: 30, dropped: 0.5 });
    expect(result.normal?.row?.p95Ms).toBeCloseTo(33.3, 1);
    expect(result.noShadow?.row?.frames).toEqual({ frames: 60, fps: 60, dropped: 0 });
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
        { variant: 'noShadow', scenario: 'row', intervals: at60 },
      ]),
      skipped: [],
    });

    expect(text.split('\n')).toEqual([
      'perf (90 s):',
      '  normal           row: 30 fps, 50 % dropped, p95 33.3 ms',
      '  noShadow         row: 60 fps, 0 % dropped, p95 16.7 ms',
    ]);
  });

  it('shows an error as it came', () => {
    expect(describePerf('Error: boom')).toBe('perf: "Error: boom"');
  });
});

describe('intro runs', () => {
  it('plays every variant, then again', () => {
    const variants = Object.keys(BOOT_VARIANTS);

    expect(bootPlan(2)).toEqual([...variants, ...variants]);
  });

  it('weighs the dropped frames of each run by its frames', () => {
    const result = summarizeBoot([
      { variant: 'normal', frames: 100, dropped: 0.6, readyMs: 2000 },
      { variant: 'normal', frames: 300, dropped: 0.2, readyMs: 2200 },
      { variant: 'noLandFade', frames: 200, dropped: 0.1, readyMs: null },
    ]);

    expect(result).toEqual({
      normal: { runs: 2, dropped: 0.3, readyMs: 2100 },
      noLandFade: { runs: 1, dropped: 0.1, readyMs: null },
    });
    expect(describeBoot({ results: result }).split('\n')).toEqual([
      'bootPerf:',
      '  normal           30 % dropped, ready at 2100 ms (2 runs)',
      '  noLandFade       10 % dropped, ready at ? ms (1 runs)',
    ]);
  });
});
