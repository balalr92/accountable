# Intent: dark mode

## Problem

Accountable only has a light mode, and some people prefer a dark screen.

## Proposed outcome

A dark mode with a toggle on every page, across every section.

## Constraints

- Light mode stays the default, and the app remembers the choice.
- Light mode looks exactly as it does today, apart from the toggle.
- Colors stay in one place, as tokens, with no scattered overrides.
- Text in dark mode meets the same contrast rules as spec.md.
- Charts, dialogs and messages follow the mode too.
- No new dependencies unless the plan makes the case for one.

## Decisions

Confirmed by the product owner on 2026-11-29:

- The choice is remembered in the browser's localStorage, with no backend change. The mode is applied before the first paint, so a dark page never flashes light.
- The toggle is a 36px sun/moon icon button (lucide-react) at the far right of the top bar, after "New deal", with an accessible label and a tooltip.
- Dark mode follows the brand skill's dark palette: a `#04232E` page with black panels and cards.
- HTML mockups of the dark dashboard and pipeline go in `docs/mockups/` and are approved before any code is written. They settle details such as the Midnight revenue panel and the Midnight Negotiation stage color on a dark page.

## Not in this change

- Following the device's own dark mode setting.
- A layout for phones.

## Success criteria

1. npm run check passes.
2. A new end-to-end test proves that the toggle works and is remembered after a reload.
3. Screenshots of the dashboard and the pipeline in both modes are saved in docs/changes/dark-mode/.
