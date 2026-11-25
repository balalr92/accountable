# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

- `docs/intent.md`: what we're building
- `docs/TECH_STACK.md`: the stack
- `docs/STATUS.md`: what's done so far

Update `docs/STATUS.md` when you finish a piece of work

## Testing

Run `npm test` from the repo root before calling any work done. It runs every layer in order: backend (pytest: unit, API, speed), frontend (Vitest), then end-to-end (Playwright in `e2e/`, which starts the app itself). It exits non-zero as soon as any test fails, so a passing run means everything passed. Fix failures until it is green. Run it once at a time, and leave a few seconds between runs so the ports are released.
