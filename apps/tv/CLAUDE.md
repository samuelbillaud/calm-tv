# The TV app

Rules for `apps/tv/`, in addition to the repository's `CLAUDE.md`. Paths below are relative to `apps/tv/`.

## Constraints of the TV

- The web engine is **Chromium 94** (Tizen 7). No API or CSS newer than that: no `:has()`, no container
  queries, no `structuredClone`, no `Array.prototype.findLast`; `tsconfig.json` stops at ES2022 for that reason.
- Animate only `transform` and `opacity`. Never blur the whole screen.
- Launching an app never waits for an animation: launch first, animate alongside.
- Everything is driven by the arrow keys, OK and Back. Navigation is spatial; never rely on `tabindex` or a pointer.
- Every device access goes through `src/platform/` (Tizen and demo implementations of the same interface).
  Tizen APIs fail gracefully: a missing API hides the information, it never breaks the screen.

## Code

- Strict TypeScript with `noUncheckedIndexedAccess`; no non-null assertions (`!`): use `defined`, `itemAt` or
  `requireElement` from `src/lib/assert.ts`.
- Imports are sorted by Perfectionist (type imports first, then packages, then relative paths, then styles);
  a blank line comes before every `return` and after `const`/`let` declarations (Stylistic).
- Only erasable TypeScript syntax (no enums, no parameter properties): Node runs `scripts/` directly.
- Pure logic (no DOM) lives in its own module and has unit tests in `tests/unit/`.
- Interface behaviour is tested in Chromium in `tests/browser/`, through `mount()`.
- User-facing strings go in `src/i18n.ts`, in French and English. Code, identifiers, comments and commits: English.
