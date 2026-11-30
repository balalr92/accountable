# Plan: dark mode

This plan builds what `docs/changes/dark-mode/intent.md` asks for and `docs/spec.md` describes (4.1, 4.2, 4.12, R-30 to R-32). Where this plan and the spec disagree, the spec wins, and where the spec and the intent disagree, the intent wins. Risks have IDs (D1 to D14) so the phases and tests can refer to them.

It adds no dependencies. Everything it needs is already in the app: CSS custom properties, lucide-react's `Sun` and `Moon` icons, and Sonner's own CSS variables for toasts.

It has four sections:

1. **Files that change**: every file this change adds or edits
2. **Order of work**: the phases, what each one does, and its exit check
3. **Risks**: what could go wrong, and what the plan does about it
4. **Proof**: the unit and end-to-end tests, and how each success criterion is shown

---

## 1. Files that change

Paths are from the repo root. The backend doesn't change.

### 1.1 Frontend: theme and toggle (new)

| File | What it does |
|---|---|
| `frontend/src/lib/theme.ts` | `Theme` type (`'light' \| 'dark'`), the storage key `accountable-theme`, `readTheme()` (anything but `'dark'`, or storage that throws, gives `'light'`), `saveTheme()` (swallows storage errors), `applyTheme()` (sets `data-theme` on `<html>`) |
| `frontend/src/lib/theme.test.ts` | unit tests, section 4.1 |
| `frontend/src/components/ThemeToggle.tsx` | the 36px icon button (R-30): moon in light mode, sun in dark mode, `aria-label` and `title` "Switch to dark mode" or "Switch to light mode". Starts from the attribute the inline script set, so it never disagrees with the page |
| `frontend/src/components/ThemeToggle.module.css` | its styles, the same size and focus ring as the other top bar controls |
| `frontend/src/components/ThemeToggle.test.tsx` | unit tests, section 4.1 |

### 1.2 Frontend: edited

| File | Change |
|---|---|
| `frontend/index.html` | a short inline script in `<head>`, before the stylesheet and bundle, that reads `accountable-theme` inside `try`/`catch` and sets `data-theme` on `<html>` (R-31, D2) |
| `frontend/src/styles/tokens.css` | the full light set and the dark set from spec 4.1. New tokens: `--field`, `--control`, `--warn-tint`, `--selected`, `--on-selected`, `--on-fill`, `--scrim` (and `--scrim-strong` for the confirm dialog's 0.4), stage colours, text and tints (`--stage-new`, `--stage-new-ink`, `--stage-new-tint` and so on), status pill colours, revenue panel colours (same in both modes), `--lost-bar`, `--drop-wash`, `--hover-wash` and the toast colours (D4) |
| `frontend/src/styles/base.css` | maps Sonner's `--normal-bg`, `--normal-border` and `--normal-text` to the toast tokens (D4) |
| `frontend/src/components/TopBar.tsx` | adds `ThemeToggle` after "New deal" |
| `frontend/src/components/TopBar.module.css` | `#fff` on the current tab becomes `--on-selected`, the pill becomes `--selected` |
| `frontend/src/components/Button.module.css` | secondary uses `--control` and `--ink`; danger text uses `--on-fill` |
| `frontend/src/components/Combobox.module.css`, `MoneyInput.module.css`, `TablePager.module.css`, `form.module.css` | `#fff` backgrounds become `--field`; the marked field (`#fffaf0`) becomes `--warn-tint` |
| `frontend/src/components/SidePanel.module.css`, `ConfirmDialog.module.css` | backdrops become `--scrim` and `--scrim-strong` |
| `frontend/src/components/TimelineItem.module.css` | the stage-change icon uses `--selected` and `--on-selected` |
| `frontend/src/components/Pill.tsx` | status colours become `var(--status-lead)` and so on, with `--on-fill` or `--midnight` text |
| `frontend/src/features/contacts/StatusChips.module.css`, `features/activities/ActivityForm.module.css`, `features/dashboard/Panels.module.css` | selected chips and toggles use `--selected` and `--on-selected`; `#fff` panels become `--panel` |
| `frontend/src/features/dashboard/Revenue.module.css` | its 12 colours become the revenue tokens |
| `frontend/src/features/dashboard/RevenueChart.tsx` | its 10 colours become `var(--...)` revenue tokens |
| `frontend/src/features/dashboard/WonLostChart.tsx` | grid `--line`, axis `--ink-3`, hover band `--hover-wash`, won `--sea-green`, lost `--lost-bar` |
| `frontend/src/features/dashboard/FunnelChart.tsx` | label fills become `--ink` and `--ink-2` |
| `frontend/src/features/pipeline/StageColumn.tsx` | ring track becomes `--line` |
| `frontend/src/features/pipeline/Board.module.css`, `SortableCard.module.css` | the drop washes become `--drop-wash` |
| `frontend/src/lib/stages.ts` | `color`, `text` and `tint` become `var(--stage-...)` strings, so `Pill`, `FunnelChart`, `ClosedColumn`, `DealCard` and `StageColumn` need no edits of their own |
| `frontend/src/styles/tokens.test.ts` (new) | colour-rule tests, section 4.1 (D11) |
| `frontend/src/styles/contrast.test.ts` (new) | contrast tests on the tokens, section 4.1 (D5) |

### 1.3 End-to-end (`e2e/`)

| File | Change |
|---|---|
| `e2e/light-unchanged.spec.ts` (new) | records the painted colours of every element on each screen in light mode and compares them with a baseline taken before the change (D1) |
| `e2e/light-unchanged.spec.ts-snapshots/` (new) | the baseline, made in Phase 0 on today's code |
| `e2e/theme.spec.ts` (new) | flow 9 and the dark-mode checks, section 4.2 |
| `e2e/fixtures.ts` | a `useTheme(page, 'dark')` helper that sets localStorage through `addInitScript` |
| `e2e/console.spec.ts` | runs flow 8 in both modes |
| `e2e/screenshots.spec.ts` | also takes every screen in dark mode |

### 1.4 Docs and mockups

| File | Change |
|---|---|
| `docs/mockups/dark.css` (new) | the dark token values from spec 4.1, on top of `final.css` |
| `docs/mockups/dark-dashboard.html`, `dark-pipeline.html` (new) | the final mockups with `data-theme="dark"`, plus their screenshots `dark-dashboard.png` and `dark-pipeline.png` |
| `docs/changes/dark-mode/dashboard-light.png`, `dashboard-dark.png`, `pipeline-light.png`, `pipeline-dark.png` (new) | success criterion 3 |
| `docs/spec.md` | only if the mockup review changes a value, plus the R-30 wording fix (D8) and whatever the owner decides on D5 |
| `docs/STATUS.md` | a line per phase |

---

## 2. Order of work

Light mode has to stay exactly the same (R-32), and most of the work is moving 66 hard-coded colours into tokens. So the baseline comes first, the token move happens while only light mode exists, and dark values arrive only after the move is proved harmless. The mockups gate any code, as the intent asks.

Each phase ends with `npm run check` green and a commit, unless it says otherwise.

### Phase 0: Light baseline

- Write `e2e/light-unchanged.spec.ts` on today's code and record its snapshots: dashboard, pipeline, the three lists, the three record pages, an open side panel and an open delete dialog, at 1440px.
- Run it twice to show it is stable before anything changes.
- **Exit**: the baseline is committed and passes twice in a row.

### Phase 1: Dark mockups (gate)

- Build `dark.css`, `dark-dashboard.html` and `dark-pipeline.html` from `final.css` with the spec 4.1 dark tokens. Screenshot them.
- Settle the open points with the owner: the revenue panel on a dark page, light Midnight `#7FB3C4` for Negotiation (D7), the lost bars, and the two inherited contrast failures (D5).
- Update `docs/spec.md` with any changed values, the decisions in section 8, and the R-30 wording (D8).
- **Exit**: the owner approves both mockups. No app code in this phase.

### Phase 2: Every colour a token, light mode only

- Add the light tokens from section 1.2, using today's exact values.
- Move every hard-coded colour in the files in section 1.2 to `var(--...)`, including `stages.ts`, `Pill.tsx` and the three charts.
- Start with one chart as a spike to confirm Recharts SVG attributes accept `var(--...)` (D3).
- Add `tokens.test.ts`.
- **Exit**: `light-unchanged` passes with no snapshot updates, the scan test finds no colours outside `tokens.css`, and `npm run check` is green.

### Phase 3: Theme switch

- Add `lib/theme.ts`, the inline script in `index.html`, `ThemeToggle` and the toggle in the top bar.
- Add the dark token block and `color-scheme: dark`.
- Map Sonner's variables to the toast tokens.
- Add `theme.test.ts`, `ThemeToggle.test.tsx`, `contrast.test.ts` and the first part of `theme.spec.ts`: default, toggle, reload and no flash.
- **Exit**: unit and end-to-end theme tests pass, and `light-unchanged` still passes with the toggle excluded.

### Phase 4: Dark mode on every screen

- Compare every screen in dark mode with the approved mockups at 1440px, and every screen at 1280px and 1180px (D6).
- Fix anything that is off in the tokens, not in components.
- Go through the states screenshots miss: hover, focus, dragging, the drop placeholder, skeleton rows, the reopen prompt, the search popover, toasts, date pickers and scrollbars (D12, D13).
- Finish `theme.spec.ts` (dialogs, toasts and charts follow the mode) and run `console.spec.ts` in both modes.
- **Exit**: `npm run check` green twice in a row.

### Phase 5: Proof and walkthrough

- Save the four 1440px screenshots of the dashboard and pipeline in both modes from `test-results/screens/` to `docs/changes/dark-mode/`.
- A person tries every screen in Chrome in both modes, the way a salesperson would, with no console errors (spec section 7).
- Update `docs/STATUS.md`. Then follow `docs/REVIEW.md`, and `docs/IMPROVE.md` at Deploy.
- **Exit**: success criteria 1 to 3 met (section 4.3).

---

## 3. Risks

| ID | Risk | Why it matters | What the plan does |
|---|---|---|---|
| D1 | **Light mode drifts during the token move.** 66 colours in 21 files change hands, and there are no colour assertions in today's tests. | R-32 says light mode looks exactly the same. A wrong token is easy to miss by eye. | A baseline of every element's painted colours (colour, background, borders, outline, fill, stroke, shadow, gradient) taken on today's code in Phase 0. Phase 2 must pass it with no updates. Colours, not pixels, so fonts, chart animation and the date don't make it flaky. Only elements that paint something of their own are recorded, to keep the snapshot small. |
| D2 | **A dark page flashes light on load.** React applies state only after the bundle loads. | R-31, and it looks broken every time the page opens. | The inline script in `index.html` sets `data-theme` before the stylesheet and bundle load. Proved by an end-to-end test that blocks the bundle and still finds a dark page. |
| D3 | **SVG attributes and `var()`.** Recharts passes colours as SVG attributes (`fill`, `stroke`, `stopColor`). | If `var()` doesn't resolve there, charts lose their colours in both modes. | Phase 2 starts with one chart as a spike, checked in Chrome. If it fails, a small `useTokenColor` hook reads the computed token and re-renders when `data-theme` changes. The end-to-end test reads the chart's computed fill in both modes. |
| D4 | **Toasts use Sonner's own greys today.** Its light theme is `#fff`, a `hsl(0,0%,93%)` border and `hsl(0,0%,9%)` text, not brand tokens. | Mapping toasts to `--panel` and `--ink` would change light mode and break R-32. | Toast tokens whose light values are Sonner's exact defaults and whose dark values are `--panel`, `--line` and `--ink`. They are set on `[data-sonner-toaster]` with enough specificity to beat Sonner's theme rule. They're CSS, not a React prop, so an open toast switches with the page. |
| D5 | **Inherited contrast failures.** White on Raspberry (3.62:1) and white on Cerulean (3.96:1) fail AA for normal text, and they look the same in both modes. `--ink-3` in light mode fails too (3.31:1). | The intent says dark mode meets the spec's contrast rules. Light mode can't change. | **Open decision for the owner in Phase 1**: record them as known exceptions in spec 4.11, or fix them in a later change. Until then, `contrast.test.ts` lists them by name as exceptions, so nothing new can slip in alongside them. |
| D6 | **Top bar space.** One more 36px button on the right. | At 1180 to 1280px the bar is already tight. Overflow would break flow 10. | The existing layout test and screenshots at 1180px and 1280px. If it overflows, the search box gets narrower before anything else moves. |
| D7 | **The mockups change the spec's values.** The dark values in spec 4.1 and 4.2 haven't been approved yet. | Building before approval means building twice. | Phase 1 is a gate. Values change in `tokens.css` and the spec together. |
| D8 | **R-30 says an open side panel or dialog switches mode.** Both are modal with a scrim, so the toggle can't be reached while they're open. | A requirement that can't be tested or met. | Phase 1 changes the wording to toasts and the search popover, the things that can be open, and the end-to-end test checks a toast. |
| D9 | **Storage is unavailable.** Private windows, blocked site data, or `localStorage` throwing. | The app must still open, in light mode. | `readTheme` and `saveTheme` catch errors, and so does the inline script. Unit tests make storage throw. |
| D10 | **The inline script and `theme.ts` drift apart.** The script can't import the module. | A different key or value means the choice is saved but never applied. | A unit test reads `index.html` and checks it uses the same key and values as `theme.ts`. The reload test covers the rest. |
| D11 | **Hard-coded colours creep back.** | The intent says colours stay in one place. A stray `#fff` shows up only in dark mode. | `tokens.test.ts` scans `frontend/src` for hex, `rgb`, `hsl` and named colours outside `tokens.css` and tests. It also checks that every `var(--x)` used is defined, since a typo renders as transparent with no error. |
| D12 | **Native controls stay light.** Date pickers, scrollbars and select menus. | A white date picker in dark mode looks broken. | `color-scheme: dark` on `:root[data-theme='dark']`. An end-to-end test checks the computed value; the walkthrough checks the controls. |
| D13 | **States that screenshots miss.** Hover rows, focus rings, the lifted card (a shadow can't be seen on black), the drop placeholder and skeleton rows. | They'd look wrong only in use. | A checklist in Phase 4 and the walkthrough in Phase 5. The dark `--shadow-lift` is stronger, and the drop wash is tested in the mockup. |
| D14 | **Other open tabs don't follow.** Switching in one tab leaves another tab in the old mode until it reloads. | Small, and not in the spec. | Accepted and not built. Listening for the `storage` event would be a later change if it's wanted. |

---

## 4. Proof

### 4.1 Frontend unit tests (Vitest and Testing Library)

| File | Cases |
|---|---|
| `lib/theme.test.ts` | empty storage reads `light`; stored `dark` reads `dark`; stored `light`, `Dark`, `""` and junk read `light`; `getItem` throwing reads `light`; `saveTheme` writes the key; `saveTheme` with `setItem` throwing doesn't throw; `applyTheme` sets `data-theme` on `<html>`; `index.html` uses the same key and values as `theme.ts` (D10) |
| `components/ThemeToggle.test.tsx` | with no attribute it shows the moon and reads "Switch to dark mode" as its label and title; clicking sets `data-theme="dark"`, saves `dark`, and flips the icon and label; clicking again goes back and saves `light`; Enter and Space work; it starts as the sun when `<html>` is already dark; it is the last control in the top bar, after "New deal" |
| `styles/tokens.test.ts` | no colour literals in `frontend/src` outside `tokens.css` and test files; every `var(--x)` in `.css`, `.ts` and `.tsx` is defined in `tokens.css`; every token in the dark block also exists in the light block; every stage's `color`, `text` and `tint` is a `var(--stage-...)` that is defined (D11) |
| `styles/contrast.test.ts` | parses both token blocks and checks WCAG ratios. Dark text pairs at least 4.5:1: `--ink`, `--ink-2` and `--ink-3` on `--page`, `--panel`, `--field` and `--control`; each `-ink` colour on `--page` and `--panel`; `--raspberry-ink` on `--raspberry-tint`; `--on-selected` on `--selected`; each stage's text on its colour; `--ink` on each stage tint; `--ink` on `--warn-tint`. Graphics at least 3:1 on `--panel`: the Negotiation colour, `--lost-bar` and the Cerulean focus ring. Light pairs are checked the same way. The D5 pairs are named exceptions until the owner decides |

Existing frontend tests stay green unchanged. Coverage stays at least 80%.

### 4.2 End-to-end tests (Playwright, installed Chrome)

| File | Test |
|---|---|
| `theme.spec.ts` | **Opens in light mode (flow 9, R-31)**: with empty storage, `<html>` is `light`, the body is `#F0F4F5` and the toggle reads "Switch to dark mode" |
| `theme.spec.ts` | **A toggle on every page (R-30)**: on all eight routes the toggle is visible, labelled and last in the top bar |
| `theme.spec.ts` | **Toggles and is remembered (flow 9, success criterion 2)**: click it, and the body is `#04232E`, panels are black and the label flips. Reload, and it is still dark with `dark` saved. Toggle back, reload, and it is light |
| `theme.spec.ts` | **No flash (R-31, D2)**: with `dark` saved and the request for `/src/main.tsx` blocked, the bare page already has `data-theme="dark"` and a `#04232E` body |
| `theme.spec.ts` | **Bad values (D9)**: with `accountable-theme` set to junk, the app opens in light mode |
| `theme.spec.ts` | **Everything follows the mode**: in dark mode, the side panel and delete dialog are black over the dark scrim; the search popover is black; a toast after a save is black with Sea Mist text; on the dashboard the Won and lost grid stroke is the dark `--line` and the lost bars are `#4A6670`; on the pipeline the Negotiation dot is `#7FB3C4`; the revenue panel is Midnight in both modes; `<html>` has `color-scheme: dark` (D3, D4, D12) |
| `theme.spec.ts` | **A toast switches while open (D4, D8)**: save a record, switch mode while the toast shows, and its background changes |
| `console.spec.ts` | **No console errors (flow 8)**, now run once in each mode |
| `light-unchanged.spec.ts` | **Light mode unchanged (R-32, D1)**: the painted colours of every element on eight screens, an open side panel and an open delete dialog match the Phase 0 baseline, with the toggle left out |
| `screenshots.spec.ts` | every screen at 1440px, 1280px and 1180px in both modes, into `test-results/screens/`, for review against the mockups (D6, D13) |

Flows 1 to 10 keep passing unchanged. Each test gets a new browser context, so each starts in light mode.

### 4.3 Success criteria

| Criterion | Shown by |
|---|---|
| 1. `npm run check` passes | Phases 2 to 5 end with it green; Phase 4 runs it twice in a row |
| 2. An end-to-end test proves the toggle works and is remembered after a reload | `theme.spec.ts`, "Toggles and is remembered" |
| 3. Screenshots of the dashboard and pipeline in both modes in `docs/changes/dark-mode/` | `dashboard-light.png`, `dashboard-dark.png`, `pipeline-light.png` and `pipeline-dark.png`, from `screenshots.spec.ts` at 1440px, saved in Phase 5 |
