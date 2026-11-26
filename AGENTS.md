# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

- `docs/spec.md`: read this first. It describes the whole product as it stands today
- `docs/changes/<branch name>/`: one folder per change, with its `intent.md` (what this change is for) and `plan.md` (how it gets built). Read only the folder for the current change, named after the current git branch. Other folders are history
- `docs/STANDARDS.md`: the standards all code must follow
- `docs/TECH_STACK.md`: the stack
- `docs/STATUS.md`: what's done so far
- `docs/REVIEW.md`: the review policy

Update `docs/STATUS.md` when you finish a piece of work, and update `docs/spec.md` whenever a change alters what the product does

## Testing

Run `npm test` from the repo root before calling any work done. It runs every layer in order: backend (pytest: unit, API, speed), frontend (Vitest), then end-to-end (Playwright in `e2e/`, which starts the app itself). It exits non-zero as soon as any test fails, so a passing run means everything passed. Fix failures until it is green. Run it once at a time, and leave a few seconds between runs so the ports are released.
