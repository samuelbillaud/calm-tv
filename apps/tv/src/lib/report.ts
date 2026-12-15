/**
 * The parts of a TV report that need no device (see scripts/report.ts and platform/report.ts).
 */

/** Apps whose state the TV's local API is asked about, beside Calm TV and the running apps. */
export const WATCHED_APPS: Readonly<Record<string, string>> = {
  YouTube: '111299001912',
  Netflix: '3201907018807',
  'Prime Video': '3201910019365',
  'Disney+': '3201901017640',
};

/** Fields of the TV's local API that identify this TV or its owner: never put in a report. */
const IDENTIFYING = /duid|serial|mac|udn|token|^id$|ip$|^name$/i;

/**
 * A copy of what the TV's local API answered, without anything that identifies the TV.
 * Nested objects are cleaned too; anything that is not JSON is kept as it is.
 */
export function redact(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(redact);
  }
  if (typeof value !== 'object' || value === null) {
    return value;
  }

  return Object.fromEntries(
    Object.entries(value)
      .filter(([key]) => !IDENTIFYING.test(key))
      .map(([key, field]) => [key, redact(field)]),
  );
}

/** The IDs to ask the local API about: watched apps, Calm TV, and what runs, each once. */
export function appsToAsk(ownId: string | null, running: readonly string[]): string[] {
  return [...new Set([...Object.values(WATCHED_APPS), ...(ownId ? [ownId] : []), ...running])];
}
