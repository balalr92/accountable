# Status

- 2026-11-21: Intent clarified through an interview. `docs/intent.md` now covers what deleting does to linked records, stage probabilities, required fields, follow-up windows, the sample data profile, scale (thousands of records), the two-week timeline and automated testing. No code yet.
- 2026-11-21: `docs/spec.md` written: business rules with requirement IDs, data model, JSON API, brand-based design (tokens, stage colors, layouts for every screen), code structure and test plan. Its 17 open questions were then settled with the product owner (spec section 8). `docs/TECH_STACK.md` now lists the chosen libraries, ports, database file and the large seed command. No code yet.
- 2026-11-21: Three mockups of the dashboard and pipeline in `docs/mockups/`, each with a screenshot: A Clarity (white sidebar, the spec's layout), B Command (top tabs, dark revenue panel, value bar across the board) and C Focus (icon rail, Today column, drawn funnel). They are static HTML sharing `tokens.css` and `shared.js`. Picked: B's dashboard with C's funnel, C's pipeline, and B's top navigation across the app. Spec sections 4.1, 4.3, 4.8, 4.9 and 8 are updated to match.
- 2026-11-21: Final mockup of the chosen design: `docs/mockups/final-dashboard.html` and `final-pipeline.html` (with `final.css` and screenshots). The spec now points to these as the visual reference.
- 2026-11-24: `docs/plan.md` written: the files the build adds, the order of work, 18 risks with their mitigations, the backend unit, API and speed tests, frontend unit tests and 9 end-to-end flows, and ten phases (0 to 9) each with an exit check. Three proposals need the product owner's OK before their phase: bundle the fonts so the app works offline (K1), what the top bar search does (K2), and ordering Won and Lost by position (K3). No code yet.
- 2026-11-24: Built the MVP following `docs/plan.md`, phases 0 to 8 (nothing committed yet). Backend: schema, rules, models, repos and routers for every endpoint in spec section 3, startup seeding, `python -m accountable.seed [--large]` and speed tests. Frontend: tokens and bundled fonts, API layer, tables, forms, delete dialogs, record pages with timelines, the dnd-kit pipeline board and the dashboard. E2E: flows 1 to 10 plus a screenshot spec. `npm test` runs 246 backend, 102 frontend and 39 end-to-end tests, green twice in a row, and fails when one test fails. Phase 9's walkthrough by a person in Chrome is still to do.
- 2026-11-25: `npm test` documented in `AGENTS.md`. Its first run failed on two pipeline end-to-end tests. Cause of one: `dragTo` in `e2e/fixtures.ts` assumed the card was on screen, but a drop near the bottom of the window autoscrolls the board and a Cancel leaves the page scrolled, so the next drag started off screen (it failed 3 of 20 repeats). `dragTo` now scrolls the card into view first. The worker crash and the 166 second stall seen then were the board crash described in the next entry.
- 2026-11-25: Compared the app with `docs/mockups/final-dashboard.html` and `final-pipeline.html` in Chrome at 1440px (side-by-side images in `docs/mockups/compare/`). Fixed: the Pipeline and Organizations tab icons, the funnel captions (sans, not mono), the revenue chart (straight segments, no -8px offset, the mockup's aspect), the Won and lost chart (aspect, whole-number gridlines), the pipeline title centred against the stat chips, column headers that shrank when a column scrolled, the 8px gap between Won and Lost rows, and the caption line height under the column totals. Kept on purpose: the "Search" placeholder (K2), columns that scroll inside (spec 4.8) and the 5px shorter dashboard panel (the mockup's inline SVG leaves a baseline gap). Also fixed a crash: with the pointer in the 14px gap between two columns, the collision code fell back to the card's rectangle, the card hopped between columns on every update, and React threw "Maximum update depth exceeded" and unmounted the app. Pointer drags now only use what is under the pointer (`Board.tsx`); the rectangle is kept for the keyboard. A new end-to-end test slides the pointer down that gap; it fails on the old code.

## How to run it

Prerequisites: Node 24 or later, uv, and Google Chrome (for the end-to-end tests only).

| Command | What it does |
|---|---|
| `npm run dev` | installs what is missing, starts the API on port 8000 and the app on port 5173, and opens the browser on the dashboard |
| `npm run seed` | resets the database to the sample data |
| `npm run seed -- --large` | resets it, then adds about 5,000 organizations, contacts, deals and activities, for checking speed |
| `npm test` | backend (unit, API, speed), frontend, then end-to-end; stops at the first layer that fails |

- The data is in `data/accountable.db`. `ACCOUNTABLE_DB` points the app somewhere else (a relative path is from the repo root). The database is created and seeded on first start; it is not seeded again once it has tables.
- Ports can be changed with `ACCOUNTABLE_API_PORT` and `ACCOUNTABLE_WEB_PORT`. `ACCOUNTABLE_NO_OPEN=1` stops the browser opening.
- The tests use their own databases in the system temp folder (the end-to-end run resets one before each run on ports 8010 and 5180), so they never touch your data. Run them one after another, not at the same time, and leave a few seconds between runs: on Windows the previous run's servers need a moment to release their ports.
- `test-results/screens/` holds screenshots of every screen at 1440, 1280 and 1180px for the side-by-side look review.

## Where the build differs from the plan

- `e2e/global-setup.ts` isn't there. The first `webServer` command resets the test database with the seed command and then starts the API, which gives each run the same fresh start.
- The reopen prompt (R-28) is a small centred dialog, not a popover beside the card. It has the same date field, Cancel and Reopen.
- The lifted card on the board isn't tilted. The tilt made dnd-kit's keyboard coordinates treat the next card in the same column as being to the right. Left and Right now go straight to the neighbouring column.
- The move endpoint's `after_id` is the card now above the dropped card and `before_id` the card below it. A column is renumbered right after a drop whenever a neighbour would be closer than 1e-6.
- The side panel keeps Tab inside it while it is open.

## Still open

- Phase 9: the walkthrough by a person in Chrome with DevTools open, the screenshot review with the product owner, and `npm run dev` from a fresh clone (it has been run from this checkout, which has spaces in its path).
- K10: with the large data set the board has about 575 open cards. In the Vite dev server the board loads in about 1.2 seconds and the first drag frame takes about 0.5 seconds. Every API call stays under 30 ms. Virtualising the columns is the next step if that feels slow, and it needs the product owner's OK first.

