/**
 * Low-precision positions of the sun and the moon (a few tenths of a degree: plenty for a wallpaper).
 * Based on the classic formulas from the Astronomical Almanac, as popularised by SunCalc.
 * Pure functions, no DOM.
 */

import type { Location } from '../config.ts';

/** Horizontal coordinates in degrees. Azimuth: 0 = south, -90 = east, +90 = west. */
export interface Horizontal {
  alt: number;
  az: number;
}

export interface MoonPosition extends Horizontal {
  /** 0 = new moon, 0.25 = first quarter, 0.5 = full moon, 0.75 = last quarter. */
  phase: number;
}

export interface PathSample extends Horizontal {
  t: number;
}

const RAD = Math.PI / 180;
const OBLIQUITY = RAD * 23.4397;
const DAY_MS = 86_400_000;
const J1970 = 2_440_588;
const J2000 = 2_451_545;
const SYNODIC_MONTH = 29.530588853;

/** Days since J2000.0 for a Unix timestamp in milliseconds. */
const toDays = (t: number): number => t / DAY_MS - 0.5 + J1970 - J2000;

function horizontal(
  rightAscension: number,
  declination: number,
  days: number,
  { lat, lng }: Location,
): Horizontal {
  const phi = RAD * lat;
  const hourAngle = RAD * (280.16 + 360.9856235 * days) + RAD * lng - rightAscension;
  const alt = Math.asin(
    Math.sin(phi) * Math.sin(declination) +
      Math.cos(phi) * Math.cos(declination) * Math.cos(hourAngle),
  );
  const az = Math.atan2(
    Math.sin(hourAngle),
    Math.cos(hourAngle) * Math.sin(phi) - Math.tan(declination) * Math.cos(phi),
  );

  return { alt: alt / RAD, az: az / RAD };
}

/** Sun position at time `t` (ms) seen from `location`. */
export function sunPosition(t: number, location: Location): Horizontal {
  const d = toDays(t);
  const meanAnomaly = RAD * (357.5291 + 0.98560028 * d);
  const center =
    RAD *
    (1.9148 * Math.sin(meanAnomaly) +
      0.02 * Math.sin(2 * meanAnomaly) +
      0.0003 * Math.sin(3 * meanAnomaly));
  const eclipticLongitude = meanAnomaly + center + RAD * 102.9372 + Math.PI;
  const rightAscension = Math.atan2(
    Math.sin(eclipticLongitude) * Math.cos(OBLIQUITY),
    Math.cos(eclipticLongitude),
  );
  const declination = Math.asin(Math.sin(OBLIQUITY) * Math.sin(eclipticLongitude));

  return horizontal(rightAscension, declination, d, location);
}

/** Moon position and phase at time `t` (ms) seen from `location`. */
export function moonPosition(t: number, location: Location): MoonPosition {
  const d = toDays(t);
  const meanLongitude = RAD * (218.316 + 13.176396 * d);
  const meanAnomaly = RAD * (134.963 + 13.064993 * d);
  const meanDistance = RAD * (93.272 + 13.22935 * d);
  const longitude = meanLongitude + RAD * 6.289 * Math.sin(meanAnomaly);
  const latitude = RAD * 5.128 * Math.sin(meanDistance);
  const rightAscension = Math.atan2(
    Math.sin(longitude) * Math.cos(OBLIQUITY) - Math.tan(latitude) * Math.sin(OBLIQUITY),
    Math.cos(longitude),
  );
  const declination = Math.asin(
    Math.sin(latitude) * Math.cos(OBLIQUITY) +
      Math.cos(latitude) * Math.sin(OBLIQUITY) * Math.sin(longitude),
  );
  // Reference new moon: 2000-01-06 18:14 UTC, 5.26 days after J2000.
  const phase = ((((d - 5.26) / SYNODIC_MONTH) % 1) + 1) % 1;

  return { ...horizontal(rightAscension, declination, d, location), phase };
}

/** Fraction of the moon's disc that is lit (0 → 1). */
export const moonIllumination = (phase: number): number => (1 - Math.cos(2 * Math.PI * phase)) / 2;

/** Local midnight (ms) of the day containing `t`. */
export function startOfDay(t: number): number {
  const day = new Date(t);

  day.setHours(0, 0, 0, 0);

  return day.getTime();
}

/** Samples a body's path over the local day containing `t`. */
export function dailyPath(
  positionAt: (t: number) => Horizontal,
  t: number,
  stepMinutes = 5,
): PathSample[] {
  const start = startOfDay(t);
  const samples: PathSample[] = [];

  for (let minute = 0; minute <= 24 * 60; minute += stepMinutes) {
    const time = start + minute * 60_000;
    const { alt, az } = positionAt(time);

    samples.push({ t: time, alt, az });
  }

  return samples;
}
