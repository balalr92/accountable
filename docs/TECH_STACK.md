This project will use the following high level technical stack:

1. Node.js 26, the current LTS (24 or later works) / TypeScript for the frontend, using React and Vite, in `frontend/`. TypeScript is pinned to 6.0 (`~6.0.3`) because typescript-eslint doesn't run on TypeScript 7 yet (it has no JS compiler API and typescript-eslint supports below 6.1); ESLint is on 9 for the same reason, since eslint-plugin-jsx-a11y doesn't support 10. Move both up when those plugins do.
2. Python 3.12 for the backend using uv, with FastAPI, in `backend/`, with `pyproject.toml` and `uv.lock` at the repo root

The frontend gets its data from the backend's JSON API. The backend keeps the data in a local SQLite database file, using SQLAlchemy Core with no raw SQL, and fills it with the sample data when the database is new.

Prefer popular, well-supported libraries to custom code, such as for the data tables, the charts and the drag-and-drop pipeline. Don't hand-roll what a mature library does well.

The libraries chosen in `docs/spec.md`:

- Frontend: React Router, TanStack Query, TanStack Table, React Hook Form with Zod, dnd-kit, Recharts, lucide-react and Sonner
- Backend: FastAPI with Pydantic v2, SQLAlchemy Core and Uvicorn
- Fonts from Google Fonts: Instrument Sans, Instrument Serif and JetBrains Mono

The database file is `data/accountable.db`, which git ignores. The backend runs on port 8000, and the Vite dev server runs on port 5173 and passes `/api` on to the backend.

For now it runs locally. Later, Supabase will provide sign-in and the database, and the app will be deployed to Render.

Commands are npm scripts in a `package.json` at the repo root, with `frontend/` as an npm workspace, so they work the same on Mac, Linux and Windows:

- `npm run dev` starts the backend and the frontend together
- `npm test` runs all the tests and fails if any test fails
- `npm run seed` resets the database to the sample data
- `npm run seed -- --large` also adds about 5,000 records per table, for checking speed
- `npm run check` runs the formatting, lint, type, complexity and secret checks, then all the tests, and `npm run check:quick` skips the end-to-end tests

CI is one GitHub Actions job, `.github/workflows/ci.yml`, that runs on every push. It installs gitleaks, Node and uv, then runs `npm run check:quick`. It leaves out the end-to-end tests, which run only on a developer's computer in `npm run check`, so run that before each merge.

`docs/STATUS.md` says how to run the app. `README.md` is the course's own guide, so leave it as it is.

Code checks: Prettier and ESLint (with typescript-eslint, eslint-plugin-react-hooks and eslint-plugin-jsx-a11y) and `tsc` for the frontend; ruff and ty for the backend; gitleaks for secrets. Cyclomatic complexity is capped at 15 per function (ESLint `complexity`, ruff `C901`). Unit test coverage must be at least 80% (`@vitest/coverage-v8` and `pytest-cov`).

Testing will cover:

1. Unit tests for the frontend, using Vitest
2. Unit, API and speed tests for the backend, using pytest with FastAPI's TestClient
3. End-to-end tests of the whole app in a browser, in `e2e/`, using Playwright Test (`@playwright/test`) with the installed Google Chrome. They start the app themselves, so `npm test` needs nothing else running.

The tests use a database of their own, so running them never changes your data.
