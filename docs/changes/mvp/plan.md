# Plan: building the Accountable MVP

This plan builds what `docs/intent.md` asks for and `docs/spec.md` describes, with the stack in `docs/TECH_STACK.md`. The visual reference is `docs/mockups/final-dashboard.html` and `docs/mockups/final-pipeline.html`. Requirement IDs (R-xx) are the spec's. Where this plan and the spec disagree, the spec wins, and where the spec and the intent disagree, the intent wins. Section 3 lists the three places (K1 to K3) where this plan changed the spec. The product owner agreed them on 2026-11-24 and they're now in the spec.

It has four sections:

1. **Files that change**: every file the build adds or edits
2. **Order of work**: what depends on what, and why the phases run in this order
3. **Risks and proof**: what could go wrong, and the unit and end-to-end tests that prove it didn't
4. **Phases**: the work in phases, each with its exit check and a commit

---

## 1. Files that change

Everything is new except the docs. Paths are from the repo root. Modules stay short: one job per file, and a file that grows past about 200 lines gets split.

### 1.1 Repo root

| File | What it does |
|---|---|
| `package.json` | npm workspace with `frontend/`. Scripts: `dev`, `seed`, `test`, `test:backend`, `test:frontend`, `test:e2e`. Dev dependencies: `concurrently`, `@playwright/test` |
| `package-lock.json` | lock file |
| `pyproject.toml` | Python 3.12 project `accountable`, with its package at `backend/accountable` (hatchling `packages = ["backend/accountable"]`) so `uv run` can import it from anywhere. Dependencies: `fastapi`, `uvicorn[standard]`, `sqlalchemy`, `pydantic`, `email-validator`. Dev group: `pytest`, `httpx`. pytest settings: `testpaths = ["backend/tests"]`, a `slow` marker |
| `uv.lock` | lock file, from `uv add` |
| `.python-version` | `3.12` |
| `scripts/dev.mjs` | the one command's launcher, using only Node built-ins until the install is done: runs `npm install` if `node_modules` is missing, runs `uv sync`, then starts the backend and frontend through `concurrently` |
| `.gitignore` | no change needed: `*.db`, `node_modules/`, `.venv/`, `test-results/` and `playwright-report/` are already ignored |

### 1.2 Backend (`backend/`)

| File | What it does |
|---|---|
| `accountable/__init__.py` | package marker |
| `accountable/main.py` | `create_app()`: mounts the routers under `/api`, and a lifespan hook that creates the tables and seeds an empty database (R-22) |
| `accountable/db/schema.py` | the four SQLAlchemy Core `Table`s, indexes, the `(stage, position)` index and the one-of-contact-or-deal check constraint |
| `accountable/db/engine.py` | the database path from `ACCOUNTABLE_DB` (default `data/accountable.db`, resolved from the repo root, not the working directory), creates the folder, and a connect listener for `PRAGMA foreign_keys=ON` |
| `accountable/rules/stages.py` | stage list, usual probabilities, open or closed, `apply_stage_change()` for R-01 to R-03 and R-28, `is_late()` (R-04) |
| `accountable/rules/money.py` | `expected_revenue()` and group sums (R-06) |
| `accountable/rules/follow_ups.py` | `group_follow_up()`: overdue, due today, upcoming or hidden (R-14) |
| `accountable/rules/positions.py` | `position_between()` and `needs_renumber()` (R-19) |
| `accountable/rules/dashboard.py` | pure maths on rows: month buckets, funnel "at this stage or later", win rate, month-on-month change |
| `accountable/models/common.py` | list params (`q`, `sort`, `order`, `page`, `page_size`), the `Page[T]` response, shared validators (trimming, website `https://`) |
| `accountable/models/organizations.py`, `contacts.py`, `deals.py`, `activities.py` | Pydantic v2 create, update and read models with the required-field and format rules (R-16, R-17) |
| `accountable/models/pipeline.py`, `dashboard.py` | move request and response; dashboard response |
| `accountable/repos/listing.py` | one helper that applies search (escaped `contains`, case-insensitive), the allowed sort columns, `id` as tie-break and paging, and counts the total (R-20) |
| `accountable/repos/organizations.py`, `contacts.py`, `deals.py`, `activities.py` | queries for each table: list, get with linked records, create, update, delete, delete impact, duplicates, timelines |
| `accountable/repos/pipeline.py` | board query (R-21), the move transaction with renumbering |
| `accountable/repos/dashboard.py` | the queries behind each dashboard key |
| `accountable/routers/deps.py` | `get_conn` (a connection and transaction per request) and `get_today` (the `today` query param, falling back to the server's date) |
| `accountable/routers/organizations.py`, `contacts.py`, `deals.py`, `activities.py`, `pipeline.py`, `dashboard.py` | the endpoints in spec section 3, thin: parse, call repo and rules, return |
| `accountable/seed/__main__.py` | `python -m accountable.seed [--large]`: wipes and reseeds |
| `accountable/seed/sample.py` | the fixed sample data (spec 3.6), built from a `today` argument and a fixed random seed, with a stage-change trail for each deal that moved |
| `accountable/seed/large.py` | the ~5,000-per-table generator (R-29), shared with the speed test |
| `accountable/seed/words.py` | name, company, industry and activity word lists |
| `tests/conftest.py` | a temporary database per test (outside the repo), a fixed `today`, a `TestClient`, and small factories for each record |
| `tests/unit/test_*.py` | rules and model tests (section 3.2) |
| `tests/api/test_*.py` | endpoint tests on a temp database (section 3.2) |
| `tests/speed/test_speed.py` | the speed tests, marked `slow` (section 3.2) |

### 1.3 Frontend (`frontend/`)

| File | What it does |
|---|---|
| `package.json` | React, React DOM, React Router, TanStack Query, TanStack Table, React Hook Form, `@hookform/resolvers`, Zod, dnd-kit (`core`, `sortable`, `utilities`), Recharts, lucide-react, Sonner, and the three `@fontsource` font packages (see risk K1). Dev: Vite, `@vitejs/plugin-react`, TypeScript, Vitest, Testing Library, jsdom |
| `index.html`, `vite.config.ts`, `tsconfig.json` | Vite app; `/api` proxied to `ACCOUNTABLE_API_PORT` (default 8000); port from `ACCOUNTABLE_WEB_PORT` (default 5173); `server.open` so the browser opens on `npm run dev`; Vitest config |
| `src/main.tsx`, `src/App.tsx`, `src/routes.tsx` | entry, providers (QueryClient, Router, Toaster), routes for the five sections and the three record pages |
| `src/styles/tokens.css`, `base.css` | spec 4.1 tokens, fonts, focus ring, type scale |
| `src/lib/money.ts` | `$48,000`, `$48k`, `$1.2M` (R-05) |
| `src/lib/dates.ts` | `21 Nov 2026`, relative times ("2h ago", "Yesterday", "3 days"), local `today()` as `YYYY-MM-DD`, greeting by time of day |
| `src/lib/stages.ts` | stage names, usual probabilities, colours and tints, mirroring `rules/stages.py` |
| `src/lib/followUps.ts` | which follow-up tab opens first, and each item's time label |
| `src/lib/deleteImpact.ts` | the delete dialog's sentence for each kind of record, from the impact counts (R-13) |
| `src/lib/listParams.ts` | read and write `q`, `sort`, `order`, `page`, `page_size` and filters in the URL (R-23), with the three-click sort cycle |
| `src/lib/messages.ts` | every toast and form message in one place, in the spec 4.10 tone and with no exclamation marks: "Deal saved", "Contact deleted", "Couldn't save. Check the fields marked in red.", "Couldn't move the deal. Try again." |
| `src/api/client.ts` | typed `fetch` wrapper: adds `today` to every request, turns a 422 into field errors |
| `src/api/types.ts` | TypeScript types for the API's records |
| `src/api/organizations.ts`, `contacts.ts`, `deals.ts`, `activities.ts`, `pipeline.ts`, `dashboard.ts` | query and mutation hooks per resource |
| `src/api/invalidate.ts` | which queries each change invalidates (R-24, R-26) |
| `src/components/TopBar.tsx` | brand mark, tabs with icons (labels hide below 1180px), search, "New deal" |
| `src/components/GlobalSearch.tsx` | the top bar's search results popover (see risk K2) |
| `src/components/Panel.tsx`, `Button.tsx`, `Pill.tsx`, `LateTag.tsx`, `PageHeader.tsx`, `EmptyState.tsx` | the basic pieces |
| `src/components/DataTable.tsx`, `TablePager.tsx`, `SkeletonRows.tsx`, `SearchBox.tsx` | TanStack Table in manual mode, sort arrows, row hover actions, pager, rows-per-page, debounced search (250ms) |
| `src/features/organizations/columns.tsx`, `contacts/columns.tsx`, `deals/columns.tsx` | the column definitions from spec 4.4. Organizations: name, industry, website, contacts, open deals value. Contacts: name, status, organization, job title, email, phone. Deals: name, organization, stage, value, probability, expected revenue, close date. Amounts right-aligned in mono; the late tag beside the close date. Expected revenue isn't a sort column (spec 3.1), so its heading doesn't sort |
| `src/components/SidePanel.tsx` | the 480px form panel, with the unsaved-changes check on close |
| `src/components/ConfirmDialog.tsx` | the delete dialog, focus on Cancel (spec 4.6) |
| `src/components/Combobox.tsx` | server-backed searchable picker for organization and contact. It takes an optional list of pinned options, so on the deal form the chosen organization's contacts (from `GET /api/organizations/{id}`, no new API) are listed first, then the search results without repeats (spec 4.5) |
| `src/components/MoneyInput.tsx`, `FieldError.tsx`, `DuplicateWarning.tsx` | form pieces |
| `src/components/Timeline.tsx`, `TimelineItem.tsx` | the timeline, with edit in place, delete and the follow-up checkbox. On a contact's page, an entry that comes from one of their deals carries a small link with the deal's name (spec 4.7) |
| `src/components/*.module.css` | a CSS Module beside each component that needs styles |
| `src/features/organizations/` | `OrganizationsPage.tsx`, `OrganizationPage.tsx`, `OrganizationForm.tsx`, `organizationSchema.ts` |
| `src/features/contacts/` | `ContactsPage.tsx`, `ContactPage.tsx`, `ContactForm.tsx`, `contactSchema.ts`, `StatusChips.tsx` |
| `src/features/deals/` | `DealsPage.tsx`, `DealPage.tsx`, `DealForm.tsx`, `dealSchema.ts`, `StageFilter.tsx`, `NewDealContext.tsx` (lets the top bar and pipeline columns open the deal form) |
| `src/features/activities/` | `ActivityForm.tsx`, `useActivityMutations.ts` |
| `src/features/records/useDeleteRecord.ts` | fetches delete impact, opens the dialog, deletes, toasts, navigates |
| `src/features/pipeline/` | `PipelinePage.tsx`, `Board.tsx`, `BoardStats.tsx`, `StageColumn.tsx`, `ClosedColumn.tsx`, `DealCard.tsx`, `CompactCard.tsx`, `ReopenPrompt.tsx`, `useBoardMove.ts` (optimistic update and rollback), `boardMath.ts` (pure: neighbours from a drop index, column and board totals after a move) |
| `src/features/dashboard/` | `DashboardPage.tsx`, `Greeting.tsx`, `RevenuePanel.tsx`, `RevenueChart.tsx`, `KpiTiles.tsx`, `FunnelChart.tsx`, `funnelShape.ts` (pure trapezoid maths), `WonLostChart.tsx`, `FollowUpsPanel.tsx`, `RecentActivity.tsx` |
| `src/**/*.test.ts(x)` | frontend unit tests beside their files (section 3.3) |
| `src/test/setup.ts` | Testing Library and jsdom setup |

### 1.4 End-to-end (`e2e/`)

| File | What it does |
|---|---|
| `e2e/playwright.config.ts` | `channel: 'chrome'`, one worker, `webServer` entries that start the backend on port 8010 and Vite on 5180 with `ACCOUNTABLE_DB` pointing at a temp file, `reuseExistingServer: false` |
| `e2e/global-setup.ts` | deletes the test database and runs the seed into it, so each run starts fresh |
| `e2e/fixtures.ts` | an automatic fixture that fails a test on any `console.error` or `pageerror`; helpers to open a section, read a figure, and drag a card |
| `e2e/*.spec.ts` | the flows in section 3.4 |

### 1.5 Docs

| File | Change |
|---|---|
| `docs/changes/mvp/plan.md` | this file |
| `docs/STATUS.md` | a line per finished phase, and how to install, run, reset and test the app |
| `docs/spec.md` | the three changes agreed on 2026-11-24 (fonts bundled, Won and Lost order, top bar search): done |
| `README.md` | not touched: it's the course's guide |

---

## 2. Order of work

The order follows the dependencies, so nothing is built on top of something untested:

```
scaffold + one command
   -> schema + engine (foreign keys on)
      -> rules (pure functions, test first)
         -> models (validation)
            -> repos + routers: organizations -> contacts -> deals -> activities -> pipeline move -> dashboard
               -> seed (uses the stage rule for its trails) -> speed tests
                  -> frontend shell, tokens, api client, lib
                     -> tables + forms + delete   (organizations first, the pattern for the other two)
                        -> record pages + timeline + activities
                           -> pipeline board
                              -> dashboard
                                 -> visual check, console check, manual walkthrough
```

Why this order:

- **Backend before frontend.** The API is fully specified in spec section 3, so the backend can be built and proved on its own, and the frontend then works against real data instead of mocks.
- **Rules before endpoints.** R-01 to R-04, R-06, R-14 and R-19 are plain functions with no database. They're written test first, and the endpoints only call them.
- **Organizations before contacts before deals.** Each one needs the one before for its links, and the first table sets the pattern (listing helper, `DataTable`, `SidePanel`, delete dialog) that the next two reuse.
- **Seed before any screen.** Every screen should look alive the moment it exists (intent, success criterion 1).
- **Pipeline and dashboard last.** They read everything else, they carry the most risk, and they depend on stage changes, activities and follow-ups already working.
- **End-to-end tests with each screen,** not at the end. Each frontend phase adds its flows, so a later phase can't quietly break an earlier one.

---

## 3. Risks and proof

### 3.1 Risks

| ID | Risk | Why it matters | What the plan does | Proved by |
|---|---|---|---|---|
| K1 | **Fonts need the internet.** The spec loads fonts from Google Fonts, but the intent says the app needs no internet to use. | The intent wins. Offline, the app would fall back to system fonts and lose the brand. | Bundle Instrument Sans, Instrument Serif and JetBrains Mono through `@fontsource` packages, and fix spec 4.1. **Agreed 2026-11-24; spec 4.1 updated.** | E2E: no request leaves `localhost` on any page |
| K2 | **The top bar search isn't defined.** The spec shows a search box in the top bar but not what it does. | A box that does nothing looks broken. | Typing shows a popover with up to 5 matches each from organizations, contacts and deals, using the existing list endpoints; Enter on a match opens it. No new API. The board header's search and "New deal" (spec 4.8) are these same top bar controls, so the pipeline page gets no second search box. **Agreed 2026-11-24; spec 4.3 updated.** | E2E flow 9 |
| K3 | **Won and Lost order conflicts.** R-21 shows the 50 with the latest close dates, but spec 4.8 says a dropped card goes to the top of its list. A deal won with a close date last month would jump down after the refresh. | A card that moves by itself after a drop feels like a bug. | Won and Lost are ordered by `position` like the other columns; a drop gets the top position; the seed sets their positions by close date, newest first, so the board starts the way R-21 describes; the column shows the 50 lowest positions. **Agreed 2026-11-24; spec R-21, 3.6 and 4.8 updated.** | API test: drop on Won puts the deal first in the column; E2E flow 4 |
| K4 | **The one command on Windows, Mac and Linux.** The repo path has spaces (OneDrive), npm scripts run in `cmd.exe` on Windows, and a non-technical user may not have run `npm install`. | Success criterion 1 fails on the first try. | `scripts/dev.mjs` uses Node built-ins only until it has installed; no shell syntax in scripts (`&&` only, which `cmd.exe` supports); env vars set in config files (Playwright `webServer.env`, Vite `loadEnv`), never as `VAR=x cmd`; Ctrl+C stops both servers (`concurrently -k`). Prerequisites (Node and uv) documented in `docs/STATUS.md`. | Run `npm run dev` from a fresh clone in a path with spaces, on Windows, in Phase 0 and again in Phase 9 |
| K5 | **SQLite file inside OneDrive.** OneDrive can briefly lock files it syncs. | "database is locked" errors in daily use or in tests. | Tests and E2E use a temp folder outside the repo. Default journal mode (not WAL, which adds two more files to sync). The database path can be moved with `ACCOUNTABLE_DB`, documented in STATUS. | Test suite runs entirely outside OneDrive; manual check during the walkthrough |
| K6 | **Probability set by hand (R-02) on a partial update.** If the deal form always sends `probability`, the server can't tell a hand-set value from the auto-filled one. | A drag or form stage change would keep a stale probability, or a hand-set one would be lost. | Server rule: stage changes and `probability` absent -> usual for the new stage; both present -> keep what was sent. The form auto-fills with `setValue(..., { shouldDirty: false })` and sends `probability` only when the user changed it. | Unit tests for `apply_stage_change`; frontend unit test for the form payload; E2E flow 4 |
| K7 | **"Today" and time zones.** Today is the browser's date, timestamps are stored in UTC, and an activity's date is picked as a day. | Follow-up groups, "late", "won this month" and timeline order could be off by a day near midnight or in another time zone. | Every request carries `today`; every date rule takes `today` as an argument, never the clock. The activity form sends the picked day plus the current local time as a full ISO timestamp, so a new entry sorts above older ones that day. Timelines tie-break on `id` descending. | Unit tests with fixed `today`; API tests passing a `today` different from the server's |
| K8 | **Optimistic board moves.** The card and totals change before the server answers (R-25), and a refetch landing mid-move can undo them. | Cards flicker or jump back. | `useBoardMove` cancels pipeline queries in `onMutate`, applies `boardMath` to the cached board, rolls back on error, and replaces the totals with the server's on success. | `boardMath` unit tests; E2E flow 4 with the move request forced to fail |
| K9 | **dnd-kit across columns.** Multiple sortable lists, a compact row that becomes a full card while dragged (`DragOverlay`), keyboard dragging, screen-reader announcements and the reopen prompt are the hardest UI in the app. | The core interaction of the pipeline. | Built on dnd-kit's documented multiple-containers pattern; a `PointerSensor` activation distance so a click still opens the deal; custom announcements text. | E2E flow 4 with the mouse and with the keyboard |
| K10 | **Big open columns.** The large data set has thousands of deals; R-21 limits only Won and Lost. | Rendering hundreds of sortable cards can lag. | The large generator keeps most of its deals closed (as a real history would) and `DealCard` is memoised. Measured by hand with `npm run seed -- --large`; if a column is still slow, raise it with the product owner before adding virtualisation. | Manual check in Phase 7 |
| K11 | **Speed under 300ms** for lists, the pipeline and the dashboard with ~5,000 records per table, including sorting by computed columns (`contact_count`, `open_value`, organization name). | Intent constraint; success criterion 8. | Indexes from spec section 2; aggregates as correlated subqueries or grouped joins that SQLite can use indexes for; dashboard queries grouped in SQL, not in Python loops. The speed test times the median of 5 calls after a warm-up. | `tests/speed/test_speed.py` |
| K12 | **Search input with `%` or `_`.** | A search for "50%" would match everything. | `contains(..., autoescape=True)` with `lower()` on both sides. Case-insensitive for ASCII only, which SQLite's `lower()` covers; noted, not fixed. | API test |
| K13 | **Sort order with empty values.** "No organization" rows and contacts with no email. | Empty values split across pages, or jump around. | Empty values always sort last, both directions, then `id`. | API test |
| K14 | **Stage changes have edge cases.** Closed to closed (Won to Lost) needs no new close date; a past close date stays when closing (R-03 changes only future dates); a reorder within a column writes nothing (R-09). | Wrong history or wrong dashboard figures. | All in `apply_stage_change`, one function, tested case by case. | Unit and API tests listed below |
| K15 | **E2E tests changing shared data.** Every flow edits the same seeded database. | Tests that pass alone and fail together. | One worker; each test creates records with a unique name (`E2E <test> <timestamp>`) and asserts on before-and-after figures, never on absolute seeded totals except in flow 1. | Running `npm test` twice in a row passes both times |
| K16 | **Restart can't be done in a browser test.** | Success criterion 2 asks for "after a restart". | An API test that writes through one app, disposes its engine, starts a new app on the same file and reads it back. Also checked by hand in the walkthrough. | API test `test_persistence.py` |
| K17 | **Looking right is a judgement.** "Sharp, modern, professional" and "visually stunning" can't be asserted. | Success criterion 7. | CSS values come from `final.css` and the tokens; at the end of Phases 7 and 8, Playwright takes 1440px screenshots of the pipeline and dashboard to compare side by side with `final-pipeline.png` and `final-dashboard.png`, and every screen at 1280px and 1180px. | Screenshots reviewed with the product owner in Phase 9; E2E flow 10 measures the sizes the spec gives |
| K18 | **Two weeks.** | The deadline is part of the intent. | The phases deliver a usable CRM (tables, forms, record pages) by Phase 6, before the pipeline and dashboard. Each phase is a commit point, so a reset or a fresh session can pick up from the last one. | STATUS.md line per phase |

### 3.2 Backend tests (pytest)

**Unit tests** (`backend/tests/unit/`, no database):

| File | Cases |
|---|---|
| `test_stages.py` | R-01: new deal with no probability takes its stage's usual one, for each of the six stages; new deal with a probability keeps it. R-02: stage change sets the new usual probability; stage change with a probability keeps it; probability change alone keeps the stage; a hand-set probability survives an edit that doesn't change the stage. R-03: closing with a future close date moves it to today; closing with a past or today's date keeps it; Won to Lost with a future date moves it too. R-28: Won or Lost to an open stage without a close date is rejected; with yesterday is rejected; with today is accepted; open to open needs no close date. R-04: open and close date yesterday is late; open and today is not late; Won or Lost with a past date is not late. `is_open` for each stage |
| `test_money.py` | R-06: rounding (value 12,345 at 33% = 4,074; $50 at 25% = 13, so a half rounds up, not to even as Python's `round()` does), 0%, 100%, $0 value; group sum equals the sum of the rounded parts |
| `test_follow_ups.py` | R-14: yesterday is overdue; today is due today; tomorrow and today + 14 are upcoming; today + 15 is hidden; done is hidden whatever the date; no follow-up date is hidden |
| `test_positions.py` | R-19: between two cards is the midpoint; top is first minus 1; bottom is last plus 1; empty column gets 1; gap below 1e-6 asks for a renumber; renumbering gives 1, 2, 3 in the same order |
| `test_dashboard_rules.py` | 12 month buckets ending in the current month, empty months as zeros, a year boundary (Dec to Jan); funnel is cumulative from Won back to New and leaves Lost out; win rate with no closed deals is 0 and doesn't divide by zero; month change when last month was $0 |
| `test_models.py` | R-16: each required field missing gives its own error; contact with neither email nor phone fails, with either passes; activity with both or neither of contact and deal fails. R-17: bad email rejected; `acme.com` becomes `https://acme.com`, `http://` kept; probability -1 and 101 rejected; phone kept as typed with only outer spaces trimmed (`" +1 (415) 555-0134 x12 "`); value 0 accepted, negative and decimals rejected; client can't send `type = stage_change` |

**API tests** (`backend/tests/api/`, `TestClient` on a temp database):

| File | Cases |
|---|---|
| `test_schema.py` | foreign keys are on for every connection; the check constraint rejects an activity with both or neither link |
| `test_organizations.py` | create returns 201 and the record; get adds contacts, deals, open value and expected revenue; patch; delete returns 204. R-10: deleting keeps its contacts and deals with `organization_id` empty. R-13: delete impact counts. R-27: duplicate name check is case-insensitive and honours `exclude_id` |
| `test_contacts.py` | CRUD; `status` filter, repeated (`status=lead&status=qualified`). R-11: deleting deletes its activities, keeps its deals with no main contact, keeps those deals' activities; delete impact counts. R-27 duplicate email. Contact timeline merges its own activities and its deals' activities, newest first, deal entries labelled with the deal's name and id |
| `test_deals.py` | CRUD; list items carry `organization_name`, `contact_name`, `expected_revenue`, `is_late`; `stage` filter and `late=true`. R-08: a stage change by `PATCH` writes one "Moved from Proposal to Negotiation" entry; a patch without a stage change writes none. R-02 and R-03 through `PATCH`. R-28 reopen through `PATCH` needs a close date of today or later. R-12: deleting deletes its activities including stage-change entries. R-18: a deal with no organization can be read, moved and have its follow-ups ticked, and a `PATCH` that leaves it with no organization gives 422 |
| `test_activities.py` | create on a contact and on a deal; patch description and `follow_up_done`; delete. R-08: `PATCH` and `DELETE` on a `stage_change` give 409; `POST` with `type=stage_change` gives 422 |
| `test_lists.py` | R-20 for all three lists: search matches each listed field and is case-insensitive; `%` and `_` searched literally (K12); each allowed sort column, both directions; an unknown sort column gives 422; ties broken by `id` so two pages never share a row; empty values last (K13); `page_size` 25, 50 and 100 accepted, 30 rejected; `total` right with a search and filter |
| `test_pipeline.py` | `GET /api/pipeline`: every stage's count, total value and expected revenue; board totals count open deals only. R-21: Won with 60 deals returns 50 cards and a count of 60. `move`: changes stage and position in one transaction; writes one stage-change entry; within a column writes none (R-09); `before_id` and `after_id` give the midpoint; a tiny gap renumbers the column (R-19); a new deal goes to the top; drop on Won goes to the top (K3); Won to New without `close_date` is 422 and changes nothing; with today + 30 succeeds; the response's column and board totals match a fresh `GET` |
| `test_dashboard.py` | on a small known data set with a fixed `today`: every KPI; `monthly` 12 rows with zeros; `funnel`; `stages`; `recent_activity` is the 9 newest with names and links; `follow_ups` groups (R-14); a deal marked won this month raises this month's revenue and count; a new follow-up due tomorrow shows in `upcoming`; ticking it done removes it (R-15) |
| `test_seed.py` | R-22: an app started on a missing file creates and seeds it; started on a seeded file doesn't reseed. Seed counts and shape from spec 3.6 (25 organizations, 6 to 8 industries, 80 contacts (about 40% lead, 25% qualified and 35% customer, a few with no organization), 60 deals at every stage (about 25 open across the four open stages, 22 won and 13 lost, values from $5,000 to $100,000, closed ones spread over the last 12 months), 4 late, about 200 activities with a stage-change trail for each deal that moved, 5 overdue, 2 due today and 6 upcoming follow-ups); two seeds on the same `today` are identical; `--large` adds about 5,000 of each |
| `test_persistence.py` | K16: a record written through one app instance is read back by a new app instance on the same file |

**Speed tests** (`backend/tests/speed/test_speed.py`, marked `slow`, still run by `npm test`): one temp database per session with the sample data plus the large set (R-29). Each of these answers in under 300ms (median of 5 after a warm-up): each of the three lists searched, sorted by every allowed column, and on its last page; `GET /api/pipeline`; `GET /api/dashboard`; a contact page's timeline.

### 3.3 Frontend unit tests (Vitest and Testing Library)

| File | Cases |
|---|---|
| `lib/money.test.ts` | `$48,000`; `$0`; `$48k`; `$1.2M`; `$999k` vs `$1.0M` boundary; negative never shown |
| `lib/dates.test.ts` | `21 Nov 2026`; "2h ago", "Yesterday", "3 days"; local `today()` near midnight; greeting at 05:00, 13:00 and 19:00 |
| `lib/followUps.test.ts` | opens on Overdue when there are any, else Today, else Upcoming; time labels ("3 days" overdue, "Today", the date) |
| `lib/deleteImpact.test.ts` | the sentence for an organization, contact and deal, with 0, 1 and several linked records ("1 contact", "4 contacts") |
| `lib/messages.test.ts` | the toast and error texts match spec 4.10 and none has an exclamation mark |
| `components/DataTable.test.tsx` | grey skeleton rows while loading, with the same row count as the page size; the empty state names the search ("No deals match "acme".") and "Clear search" resets it; the sort heading cycles asc, desc, default and shows the arrow |
| `lib/listParams.test.ts` | reading and writing the URL; sort cycles asc, desc, default; changing search or rows per page goes back to page 1 |
| `features/*/xxxSchema.test.ts` | Zod schemas match the server's rules (R-16, R-17) for each record, including email-or-phone and value 0 |
| `features/deals/DealForm.test.tsx` | changing stage fills the usual probability and shows "Usual for Proposal: 40%"; a typed probability is sent, an auto-filled one isn't (K6); a deal with no organization shows the message above the field and won't save (R-18); reopening a Won deal marks the close date and blocks the save until it's today or later (R-28); the contact picker lists people at the chosen organization first, then the rest from the search, with no repeats (spec 4.5) |
| `features/contacts/ContactForm.test.tsx` | duplicate email shows the warning with a link and still saves (R-27); the check runs when the field loses focus, not on each keystroke, and the warning isn't an error (no red, doesn't block); server 422 errors show under their fields |
| `components/SidePanel.test.tsx` | Escape closes a clean form; a changed form asks first |
| `components/ConfirmDialog.test.tsx` | opens with focus on Cancel; shows the impact sentence |
| `features/pipeline/boardMath.test.ts` | neighbours from a drop index (top, middle, bottom, empty column); column and board totals after a move between open columns, from open to Won, and within a column (totals unchanged) |
| `features/dashboard/funnelShape.test.ts` | each trapezoid's top is its value over New's, its bottom the next one's; Won is a rectangle; zero values don't produce NaN |

### 3.4 End-to-end tests (Playwright Test, installed Chrome)

Each run starts with a fresh seeded test database on ports 8010 and 5180. The console fixture fails any test that logs a browser error.

| Flow | File | Steps and checks |
|---|---|---|
| 1. Dashboard opens with data | `dashboard.spec.ts` | `/` lands on the dashboard; greeting, today's date, the revenue line chart, the four tiles, the funnel with five stages, the won and lost bars, follow-ups with counts, and 9 recent activity entries are all visible and non-zero. No request goes to a host other than `localhost` (K1). Hovering a funnel piece shows its value and number of deals, and hovering the revenue chart shows the month, revenue and deals won (4.9) |
| 2. Organizations, contacts and deals CRUD | `organizations.spec.ts`, `contacts.spec.ts`, `deals.spec.ts` | For each: add through the side panel (and see a required-field error first), find it by search, sort by a column both ways and see the arrow, open it, edit it, reload and see the edit, then delete from the row. The dialog shows the counts (for example an organization with 2 contacts and 1 deal says so), Cancel keeps it, Delete removes it, and after a reload it's gone and its contacts and deals are still there with no organization. Page size 50 changes the URL and the row count. URL keeps search and sort after reload and Back (R-23). The table shows the columns in spec 4.4. A search with no matches shows the empty state and "Clear search" brings the rows back. Saving shows the toast text from `messages.ts` ("Deal saved"), and a failed save shows "Couldn't save. Check the fields marked in red." |
| 3. Filter contacts by status | `contacts.spec.ts` | Each chip shows only that status; the count matches; the filter survives a reload |
| 4. Drag on the pipeline | `pipeline.spec.ts` | Drag a Proposal card to Negotiation with the mouse: column counts, column totals, ring and board stats change at once; open the deal: stage Negotiation, probability 60%, and "Moved from Proposal to Negotiation" at the top of its timeline; the Deals table shows the new stage and 60%. Reorder a card to the middle of its own column, reload, and it's still there; its timeline has no new entry. Move a card with the keyboard (space, arrows, space). Drag a Won card into New: the reopen prompt shows today + 30; Cancel puts it back with totals unchanged; Reopen saves it. With the move request forced to fail (`page.route`), the card goes back and the toast says "Couldn't move the deal. Try again." A late card shows the "Late" tag on the board and in the Deals table |
| 5. Add a deal from a column | `pipeline.spec.ts` | "+ Add deal" in Qualified opens the form with Qualified and 20% filled in; after saving, the card is at the top of Qualified and the totals include it |
| 6. Follow-up from a contact | `follow-ups.spec.ts` | On a contact page, log a call with a follow-up date of tomorrow; it's at the top of the timeline; the dashboard's Upcoming tab lists it; tick it done; it fades out and stays gone after a reload; untick it in the timeline and it's back on the dashboard. Edit and delete an activity in the timeline; a stage-change entry has no edit or delete. On the contact page, an entry from one of their deals carries a link with the deal's name that opens the deal |
| 7. Mark a deal won | `won-deal.spec.ts` | Read this month's won revenue and deals won; open an open deal, change its stage to Won in the form and save; back on the dashboard both figures went up by the deal's value and by 1, and recent activity shows the move |
| 8. No console errors on any page | `console.spec.ts` | Visits the dashboard, pipeline, the three lists and one record page of each kind, opens each form and the delete dialog, with the console fixture on |
| 9. Top bar search (K2) | `search.spec.ts` | Typing a contact's name shows it in the popover; choosing it opens the contact |
| 10. Layout sizes | `layout.spec.ts` | At 1440px the page content is no wider than 1440px with 32px padding, and the top bar is the same on every screen with no sidebar. At 1179px the tab labels are hidden and hovering or focusing a tab shows its name; at 1180px the labels show. On the pipeline, each open column is at least 240px wide and the Won and Lost column is 210px; the board doesn't force the page itself to scroll sideways. Buttons are 36px high. Tab through each form and the board and see a visible 2px focus ring |

### 3.5 Proof of each success criterion

| Intent criterion | Proof |
|---|---|
| 1. One command, lands on the dashboard with data | K4 check in Phases 0 and 9; E2E flow 1 |
| 2. CRUD, search, sort, refresh and restart, delete asks, reset | E2E flow 2; `test_lists.py`; `test_persistence.py`; `test_seed.py`; reset tried by hand |
| 3. Contact filter, linked records on pages | E2E flows 2 and 3; `test_organizations.py`, `test_contacts.py`, `test_deals.py` get tests |
| 4. Drag changes stage and probability, order kept, totals live, add in column, late stands out | E2E flows 4 and 5; `test_pipeline.py`; `boardMath.test.ts` |
| 5. Timelines with activities and stage changes; follow-ups until done | E2E flows 4 and 6; `test_activities.py`; `test_follow_ups.py` |
| 6. Dashboard figures match the data and react | `test_dashboard.py`; E2E flows 6 and 7 |
| 7. Looks right, brand, three chart types | K17 screenshots reviewed with the product owner; E2E flow 1 checks the charts exist; E2E flow 10 checks the layout sizes |
| 8. Automated tests cover the rules and flows and pass | `npm test` green, twice in a row (K15) |
| 9. Used end to end by a person, no console errors | The walkthrough checklist in Phase 9, done in Chrome with DevTools open |

---

## 4. Phases

Each phase ends with `npm test` green, a line in `docs/STATUS.md` and a commit. A phase isn't done until its exit check passes.

### Phase 0: Scaffold and the one command

- Root `package.json` with the workspace and scripts; `pyproject.toml` and `uv.lock` via `uv add`; `.python-version`; `scripts/dev.mjs`.
- Backend: `main.py` with a `GET /api/health`; one pytest test for it.
- Frontend: Vite React TypeScript app showing "Accountable"; Vitest with one test.
- E2E: Playwright config, global setup, console fixture, one test that opens the app.
- **Exit:** from a fresh clone, `npm run dev` installs, starts both servers and opens the browser on Windows in this OneDrive path (K4). `npm test` runs all three layers and fails if one test is made to fail.

### Phase 1: Data layer and rules

- `db/schema.py`, `db/engine.py` with the foreign keys listener.
- `rules/stages.py`, `money.py`, `follow_ups.py`, `positions.py`, `dashboard.py`, test first.
- `models/` with the validation rules.
- **Exit:** every unit test in 3.2 passes; `test_schema.py` passes.

### Phase 2: Backend API

- `repos/listing.py`, then organizations, contacts, deals (with `apply_stage_change` and stage-change entries), activities, delete impact, duplicates, timelines.
- Pipeline board and `move` (R-19, R-21, R-28, K3).
- Dashboard.
- **Exit:** every API test in 3.2 except seeding passes. The OpenAPI page at `/docs` lists every endpoint in spec section 3.

### Phase 3: Seed and speed

- `seed/sample.py` and `words.py`, startup seeding in the lifespan hook, `python -m accountable.seed` and `npm run seed`.
- `seed/large.py` and `npm run seed -- --large`.
- Speed tests.
- **Exit:** `test_seed.py`, `test_persistence.py` and `test_speed.py` pass. `npm run seed` resets a database that has had changes.

### Phase 4: Frontend foundation

- Tokens, base CSS, bundled fonts (K1); `TopBar` with tabs, icons and the 1180px rule (labels hide, and each tab keeps its name as a tooltip and an `aria-label`); content area up to 1440px wide with 32px padding; routes for every page (placeholders where needed).
- `api/client.ts` with `today` and 422 handling, `api/types.ts`, `invalidate.ts`.
- `lib/` modules, including `messages.ts`, with their unit tests.
- Shared components: `Panel`, `Button`, `Pill`, `LateTag`, `PageHeader`, `EmptyState`, `SidePanel`, `ConfirmDialog`, `Combobox`, Sonner toaster.
- **Exit:** frontend unit tests for `lib/`, `SidePanel` and `ConfirmDialog` pass; every route opens with the top bar and no console errors.

### Phase 5: Tables, forms and delete

- `DataTable`, `TablePager`, `SkeletonRows`, `SearchBox`, URL state.
- Organizations list, form and delete, as the pattern; then contacts (status chips, duplicate warning) and deals (stage menu, late only, probability auto-fill, R-18 message, R-28 close date rule).
- The column definitions from spec 4.4 for each table; the deal form's contact picker lists the chosen organization's people first; the duplicate checks (R-27) run when the field loses focus; every toast and error text comes from `messages.ts`.
- `NewDealContext` so the top bar's "New deal" opens the deal form anywhere.
- **Exit:** form unit tests pass; E2E flows 2 and 3 pass.

### Phase 6: Record pages and activities

- Organization, contact and deal pages (spec 4.7).
- `Timeline`, `TimelineItem` with edit in place, delete and the follow-up checkbox; `ActivityForm`; invalidation of the dashboard (R-24).
- **Exit:** E2E flow 6 passes up to the dashboard check (finished in Phase 8). At this point the app is a usable CRM without its pipeline and dashboard.

### Phase 7: Pipeline

- `Board`, `StageColumn` with header, ring and totals, `DealCard`, `ClosedColumn` with `CompactCard` and "View all in Deals", `BoardStats`.
- dnd-kit multiple containers, `DragOverlay`, keyboard sensor, announcements, `ReopenPrompt`.
- `boardMath.ts` and `useBoardMove.ts` with optimistic update and rollback (K8).
- "+ Add deal" per column (and "+ Add" on Won and Lost).
- Board layout from spec 4.8: four equal open columns of at least 240px, the Won and Lost column at 210px, each column growing to the bottom of the window and then scrolling on its own with its header fixed, and sideways scrolling only when the columns don't fit. The page's search and "New deal" are the top bar's (K2); `BoardStats` holds the three stat chips.
- Screenshot at 1440px against `final-pipeline.png` (K17); check speed by hand with the large data set (K10).
- **Exit:** `boardMath` tests pass; E2E flows 4 and 5 pass.

### Phase 8: Dashboard

- `Greeting`, `RevenuePanel` with `RevenueChart` (Recharts area with the soft Sea Green fill) and `KpiTiles`, `FunnelChart` (SVG, `funnelShape.ts`, click opens Deals filtered by stage), `WonLostChart`, `FollowUpsPanel` with tabs and ticking, `RecentActivity`.
- Hover tooltips: the revenue chart shows the month, revenue and deals won; a funnel piece shows its value and number of deals.
- R-26 invalidation from every deal, activity and follow-up mutation.
- Load the `dataviz` skill before the first chart, and the `brand` skill before the panel styling.
- Screenshot at 1440px against `final-dashboard.png` (K17).
- **Exit:** `funnelShape` tests pass; E2E flows 1, 6 and 7 pass.

### Phase 9: Finish and walkthrough

- E2E flows 8, 9 and 10; accessibility pass (focus ring on every control, tags carry text, AA contrast with the `-ink` colours).
- Screenshots of every screen at 1440px, 1280px and 1180px, reviewed with the product owner.
- `docs/STATUS.md`: prerequisites (Node 24 or later, uv), `npm run dev`, `npm run seed`, `npm run seed -- --large`, `npm test`, and `ACCOUNTABLE_DB`.
- `npm test` twice in a row, both green (K15). `npm run dev` from a fresh clone again (K4).
- **The walkthrough (success criterion 9)**, by a person in Chrome with DevTools open, the way a salesperson would: land on the dashboard; add, search, sort, edit and delete an organization, a contact and a deal, reading every delete dialog; filter contacts; open each kind of record page; log a note, call and email with follow-ups; tick and untick a follow-up; drag cards between columns and within one; reopen a won deal; add a deal from a column; mark a deal won and check the dashboard; refresh, stop and restart the app, and see everything kept; run `npm run seed` and see the sample data back. Every screen checked by eye, and the console empty throughout.
- **Exit:** every test green, the walkthrough done with no open issues, STATUS.md says the MVP is done.
