# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

- `docs/spec.md`: read this first. It describes the whole product as it stands today
- `docs/changes/<branch name>/`: one folder per change, with its `intent.md` (what this change is for) and `plan.md` (how it gets built). Read only the folder for the current change, named after the current git branch. Other folders are history
- `docs/STANDARDS.md`: the standards all code must follow
- `docs/TECH_STACK.md`: the stack
- `docs/STATUS.md`: what's done so far
- `docs/REVIEW.md`: the review policy
- `docs/IMPROVE.md`: follow it at Deploy, after the review fixes and before the merge

Update `docs/STATUS.md` when you finish a piece of work, and update `docs/spec.md` whenever a change alters what the product does

## Checks and testing

Run `npm run check` from the repo root before calling any work done. It stops at the first failure. It runs, in order:

- Prettier, ESLint (TypeScript, React Hooks and accessibility rules, no warnings allowed) and `tsc` for the frontend
- `ruff format --check`, `ruff check` and `ty` for the backend
- a maximum cyclomatic complexity of 15 per function (ESLint `complexity`, ruff `C901`)
- gitleaks over the working tree and the git history (the git-ignored `.env` is allowed)
- `npm test`, with unit test coverage of at least 80% for the backend and for the frontend

`npm run check:quick` runs the same without the end-to-end tests, and `npm run format` fixes the formatting. CI (`.github/workflows/ci.yml`) runs `npm run check:quick` on every push, so the end-to-end tests run only on your computer: run `npm run check` before merging. Don't weaken a rule to get a check through: fix the code, or ask first if a rule doesn't suit the project.

`npm test` alone runs only the tests. It runs every layer in order: backend (pytest: unit, API, speed), frontend (Vitest), then end-to-end (Playwright in `e2e/`, which starts the app itself). It exits non-zero as soon as any test fails, so a passing run means everything passed. Fix failures until it is green. Run it once at a time, and leave a few seconds between runs so the ports are released.
