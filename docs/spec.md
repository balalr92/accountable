# Spec: Accountable

This spec describes Accountable as it stands today: what it does, the rules it follows, and how it is built and tested. It is the first document to read, and it is kept up to date as the product changes. The stack is in `docs/TECH_STACK.md`. Each change to the product has its own folder, `docs/changes/<branch name>/`, with its intent and plan. The first, `docs/changes/mvp/`, built most of what's described here, and `docs/changes/dark-mode/` added dark mode.

Requirements have IDs (R-xx) so tests and status notes can refer to them.

---

## 0. The product

### Problem

A small business keeps track of its customers and sales in spreadsheets, inboxes and people's heads. Nobody can see at a glance which companies we deal with, who our contacts are, what's in the sales pipeline, what happened last with a customer or what needs doing next.

### What Accountable is

A business management system: a sales CRM that will grow into a full Business OS, including ERP. Today it is a complete sales CRM for one person, running on their own computer, like a private Salesforce that does the everyday CRM essentials really well. It should feel sharp, modern and professional. It follows Accountable's brand guidelines (the `brand` skill), which take priority over general design guidance, in light mode or dark mode (4.12), for a laptop or desktop screen.

The user is one salesperson at a small B2B services or software firm, using it every day in place of their spreadsheets. Everyday usability comes first.

### Sections

- **Dashboard**, the landing page: revenue won by month, the open pipeline and its expected revenue, a sales funnel, won and lost by month, recent activity, and follow-ups that are coming up or overdue (4.9).
- **Organizations**: the companies we do business with. Open one to see its contacts and deals.
- **Contacts**: the people we deal with, leads and customers included, filterable by status. Open one to see their organization and a timeline.
- **Deals**: the potential sales, with stage, value and close date. A deal still open after its close date stands out.
- **Pipeline**: deals as cards on a board, one column per stage. Drag a card to change its stage or its place in a column. A deal can be added straight into a column. Totals update as soon as a card moves.

Every table has search, sortable columns, a way to add a record, and edit and delete on each row. Deleting asks first and says what happens to linked records (1.4).

### Records

- **Organization**: name, website, industry and notes. It has many contacts and many deals.
- **Contact**: name, email, phone, job title, organization and a status (lead, qualified or customer). A lead is a contact with the lead status, so there is no separate list of leads.
- **Deal**: name, organization, main contact, stage, value in US dollars, probability of close and close date.
- **Activity**: a note, call or email on a contact or deal, with a description, a date, and optionally a follow-up date and whether it's done. The server also writes stage-change entries (1.3).

### Operating rules

- It runs locally with one documented command that works on Mac, Linux and Windows, and needs no internet connection to use.
- Every change is kept: it's there after a browser refresh and every time the app starts. The choice of light or dark mode is kept by the browser (R-31).
- One documented command resets the data to the sample data (3.6).
- It stays fast with thousands of records in each table, so searching, sorting and paging happen on the server.
- Realistic sample data comes with it, so every screen looks alive on first start (3.6).

### Not in the product yet

Sign-in, user accounts or several users; following the device's own dark mode setting; a layout for phones; AI features; email, calendar or phone integrations; currencies other than US dollars; reports beyond the dashboard; tags or custom fields; changing the pipeline stages; importing or exporting data. Several people sharing the data, a record of who did what, and access from other computers are not built either.

---

## 1. Rules everyone needs to know

### 1.1 Stages and probabilities

| Stage       | Usual probability | Open or closed |
|-------------|-------------------|----------------|
| New         | 10%               | Open           |
| Qualified   | 20%               | Open           |
| Proposal    | 40%               | Open           |
| Negotiation | 60%               | Open           |
| Won         | 100%              | Closed         |
| Lost        | 0%                | Closed         |

- **R-01** A new deal takes its stage's usual probability unless the user enters one.
- **R-02** When a deal's stage changes, its probability is set to the new stage's usual probability. A probability the user edits by hand is kept until the next change of stage. Editing the stage and the probability in the same save keeps the probability the user entered.
- **R-03** When a deal moves to Won or Lost and its close date is in the future, the close date becomes today. A user can still edit it afterwards. This keeps "won this month" right on the dashboard.
- **R-04** A deal is **late** when it is open and its close date is before today.
- **R-28** A deal can be moved from Won or Lost back to an open stage. When it is, the user must give a new close date of today or later. On the board, a small prompt asks for it when the card is dropped, filled in with today + 30 days. Cancelling puts the card back. On the deal form, the close date field is marked and must be changed before the deal can be saved.

### 1.2 Money

- **R-05** Values are whole US dollars, stored as integers. They're always shown with their currency: `$48,000`, and `$1.2M` or `$48k` on charts and cards where space is tight.
- **R-06** Expected revenue of a deal = value x probability / 100, rounded to the nearest dollar. Expected revenue of a group = the sum over the group's deals.
- **R-07** "Open pipeline" means the deals at New, Qualified, Proposal or Negotiation.

### 1.3 Stage-change entries

- **R-08** Every change of stage, by drag or by form, writes an activity of type `stage_change` on the deal, described as "Moved from Proposal to Negotiation", and dated now. These entries show up in the deal's timeline and in recent activity on the dashboard. They can't be edited or deleted, so the history stays complete. They go only when their deal is deleted.
- **R-09** Moving a card within its own column is a reorder, not a change of stage, so it writes no entry.

### 1.4 Deleting

- **R-10** Deleting an organization sets `organization_id` to empty on its contacts and deals, and keeps them.
- **R-11** Deleting a contact deletes the activities logged on that contact. Deals that had this contact as their main contact are kept with no main contact, and so are their activities.
- **R-12** Deleting a deal deletes its activities, including its stage-change entries.
- **R-13** Before anything is deleted, a dialog asks first and names what will happen, with counts, for example: "Delete Northwind Logistics? Its 4 contacts and 3 deals will be kept, with no organization." The server works out the counts (see 3.2).

### 1.5 Follow-ups

- **R-14** A follow-up is an activity with a follow-up date that isn't done. The dashboard puts it in one of three groups:
  - **Overdue**: the date is before today
  - **Due today**: the date is today
  - **Upcoming**: the date is between tomorrow and today + 14 days
- Follow-ups more than 14 days away don't show on the dashboard. They still show in timelines.
- **R-15** Ticking a follow-up as done, on the dashboard or in a timeline, takes it off the dashboard straight away. Unticking it puts it back.
- "Today" is the date on the user's computer. The frontend sends it as `today=YYYY-MM-DD` on each request where it matters, so the server and the browser agree on the date.

### 1.6 Required fields

| Record       | Required                                                                 |
|--------------|--------------------------------------------------------------------------|
| Organization | name                                                                     |
| Contact      | name, status, and at least one of email or phone                         |
| Deal         | name, stage, value (0 or more), organization, close date                 |
| Activity     | type, description, date, and exactly one of contact or deal              |

- **R-16** The server checks these and rejects a bad save with 422 and an error for each field. The form shows each error under its field.
- **R-17** Emails must look like an email. Websites get `https://` added if the user leaves it out. Probabilities run from 0 to 100. Phone numbers are stored as typed, with only the spaces at either end removed, so extensions and international formats are fine. A deal's value is whole dollars and can be $0.
- **R-27** When a new or edited contact has the same email as another contact (ignoring case), or an organization has the same name as another, the form shows "A contact with this email already exists" with a link to that record. The user can still save. The check runs when the user leaves the field.
- **R-18** A deal can lose its organization when the organization is deleted (R-10). That deal still shows everywhere as "No organization". Moving its card or ticking its follow-ups still works, but saving the deal form needs an organization picked again. The form says so above the field.

---

## 2. Data model

The data is in SQLite, defined with SQLAlchemy Core `Table` objects in `backend/accountable/db/schema.py`. All ids are integers. Every table has `created_at` and `updated_at`, stored as UTC ISO timestamps.

### organizations

| Column   | Type    | Notes                     |
|----------|---------|---------------------------|
| id       | int PK  |                           |
| name     | text    | required, indexed         |
| website  | text    | nullable                  |
| industry | text    | nullable, indexed         |
| notes    | text    | nullable                  |

### contacts

| Column          | Type    | Notes                                              |
|-----------------|---------|----------------------------------------------------|
| id              | int PK  |                                                    |
| name            | text    | required, indexed                                  |
| email           | text    | nullable, indexed                                  |
| phone           | text    | nullable                                           |
| job_title       | text    | nullable                                           |
| organization_id | int FK  | nullable, `ON DELETE SET NULL`, indexed            |
| status          | text    | `lead`, `qualified` or `customer`; indexed         |

### deals

| Column          | Type    | Notes                                                         |
|-----------------|---------|---------------------------------------------------------------|
| id              | int PK  |                                                               |
| name            | text    | required, indexed                                             |
| organization_id | int FK  | nullable in the database (R-18), `ON DELETE SET NULL`         |
| contact_id      | int FK  | main contact, nullable, `ON DELETE SET NULL`                  |
| stage           | text    | one of the six stages; indexed                                |
| value           | int     | whole US dollars, 0 or more                                   |
| probability     | int     | 0 to 100                                                      |
| close_date      | date    | indexed                                                       |
| position        | float   | order within its stage column, lower is higher on the board   |

Index on `(stage, position)` for the board.

### activities

| Column          | Type     | Notes                                                       |
|-----------------|----------|-------------------------------------------------------------|
| id              | int PK   |                                                             |
| type            | text     | `note`, `call`, `email` or `stage_change`                   |
| description     | text     | required                                                    |
| occurred_at     | datetime | when it happened; indexed                                   |
| contact_id      | int FK   | nullable, `ON DELETE CASCADE`                               |
| deal_id         | int FK   | nullable, `ON DELETE CASCADE`                               |
| follow_up_date  | date     | nullable, indexed                                           |
| follow_up_done  | bool     | default false                                               |

A check constraint makes sure exactly one of `contact_id` and `deal_id` is set. SQLite foreign keys are turned on for each connection (`PRAGMA foreign_keys=ON`), so the database itself applies R-10 to R-12. The backend tests check this.

### Board order

- **R-19** A dropped card gets a `position` halfway between the cards above and below it. Dropped at the top it's the first position minus 1, and at the bottom the last plus 1. When the gap between neighbours gets below 1e-6, the server renumbers that column 1, 2, 3, and so on in the same transaction. A new deal goes to the top of its column.

---

## 3. API

JSON over HTTP under `/api`, using FastAPI with Pydantic v2 models. Dates are `YYYY-MM-DD` and timestamps are ISO 8601. Errors use FastAPI's standard `{"detail": ...}` shape.

### 3.1 Lists

Every list endpoint takes:

| Param     | Meaning                                                    |
|-----------|------------------------------------------------------------|
| `q`       | search text, case-insensitive substring match              |
| `sort`    | a column name from that endpoint's allowed list            |
| `order`   | `asc` or `desc`                                            |
| `page`    | starting at 1                                              |
| `page_size` | 25, 50 or 100; 25 by default                             |

and returns `{ "items": [...], "total": 1234, "page": 1, "page_size": 25 }`.

- **R-20** Searching, sorting and paging all happen in SQL. A sort column that isn't allowed returns 422. Ties are broken by `id` so pages stay stable.

| Endpoint                 | Search covers                         | Sortable by                                                   | Extra filters                         |
|--------------------------|---------------------------------------|---------------------------------------------------------------|---------------------------------------|
| `GET /api/organizations` | name, industry, website               | name, industry, contact_count, deal_count, open_value, created_at | -                                 |
| `GET /api/contacts`      | name, email, phone, job title, org name | name, email, organization, status, created_at              | `status` (repeatable)                 |
| `GET /api/deals`         | name, org name, contact name          | name, organization, stage, value, probability, close_date      | `stage` (repeatable), `late=true`     |

List items carry the names a row needs, such as `organization_name` and `contact_name`, so the frontend never asks again row by row. Deal items also carry `expected_revenue` and `is_late`.

### 3.2 Records

| Method and path                         | Purpose                                                                  |
|-----------------------------------------|--------------------------------------------------------------------------|
| `POST /api/{kind}`                      | create; returns the record with 201                                      |
| `GET /api/{kind}/{id}`                  | one record with what its page needs (below)                              |
| `PATCH /api/{kind}/{id}`                | partial update                                                           |
| `DELETE /api/{kind}/{id}`               | delete; returns 204                                                      |
| `GET /api/{kind}/{id}/delete-impact`    | counts for the confirm dialog, such as `{contacts: 4, deals: 3}`         |
| `GET /api/contacts/duplicates?email=&exclude_id=` | contacts with the same email, for R-27                         |
| `GET /api/organizations/duplicates?name=&exclude_id=` | organizations with the same name, for R-27                 |

`{kind}` is `organizations`, `contacts` or `deals`.

- `GET /api/organizations/{id}` adds its contacts, its deals, and its open value and expected revenue.
- `GET /api/contacts/{id}` adds its organization, the deals where it's the main contact, and its timeline.
- `GET /api/deals/{id}` adds its organization, its main contact, expected revenue, `is_late` and its timeline.
- A deal's timeline is its activities, newest `occurred_at` first.
- A contact's timeline is the activities logged on the contact plus the activities on deals where they're the main contact, newest first. Each deal entry is labelled with the deal's name and links to it.

### 3.3 Activities

| Method and path               | Purpose                                                       |
|-------------------------------|---------------------------------------------------------------|
| `POST /api/activities`        | log a note, call or email with `contact_id` or `deal_id`      |
| `PATCH /api/activities/{id}`  | edit, or tick `follow_up_done`; 409 for a `stage_change`      |
| `DELETE /api/activities/{id}` | delete; 409 for a `stage_change` (R-08)                       |

A client can't create `stage_change` activities. Only the server writes them (R-08).

### 3.4 Pipeline

| Method and path                 | Purpose                                                                          |
|---------------------------------|----------------------------------------------------------------------------------|
| `GET /api/pipeline`             | every stage with `count`, `total_value`, `expected_revenue` and its cards; also board totals for open deals |
| `POST /api/deals/{id}/move`     | body `{stage, before_id?, after_id?, close_date?}`; changes stage (R-02, R-03, R-08) and position (R-19) in one transaction, and returns the updated deal plus the new totals for each column and the board. `close_date` is required, and must be today or later, when moving from Won or Lost to an open stage (R-28); otherwise 422 |

- **R-21** Open columns return all their cards. Won and Lost return their first 50 cards, plus their full count and totals, and the column shows a "View all in Deals" link. Won and Lost are ordered by `position` like every other column (R-19), so a card dropped there stays at the top; the sample data sets their positions by close date, newest first. That keeps the board quick with thousands of closed deals.
- A card has the deal's id, name, organization name, value, probability, close date and `is_late`.

### 3.5 Dashboard

`GET /api/dashboard?today=YYYY-MM-DD` returns, in one response:

| Key                | Contents                                                                                       |
|--------------------|------------------------------------------------------------------------------------------------|
| `kpis`             | open pipeline value and count, expected revenue, revenue won over the last 12 months, revenue won this month and the change from last month, deals won this month, win rate over the last 90 days (won / (won + lost)) |
| `monthly`          | the last 12 months with `revenue_won`, `deals_won` and `deals_lost`, months with nothing included as zeros |
| `funnel`           | for each stage from New to Won, the value of deals at that stage or a later one, leaving out Lost |
| `stages`           | for each open stage, count, value and expected revenue                                        |
| `recent_activity`  | the 9 newest activities of any type, with the name and link of the contact or deal          |
| `follow_ups`       | `overdue`, `due_today` and `upcoming` lists (R-14), with the date, description and linked record |

A won deal counts in the month of its close date.

### 3.6 Seeding

- **R-22** When the database file is missing or empty at startup, the backend creates the tables and loads the sample data. `npm run seed` deletes the data and loads the sample data again.
- The sample data is made up and the same every time (fixed random seed), with dates set relative to the day it's seeded:
  - 25 organizations in 6 to 8 industries, such as logistics, healthcare, retail, manufacturing, financial services, education and hospitality
  - 80 contacts: about 40% leads, 25% qualified and 35% customers, a few with no organization
  - 60 deals from $5k to $100k: about 25 open across the four open stages, of which 4 are late, about 22 won and 13 lost, closed across the last 12 months
  - about 200 activities, including a stage-change trail for each deal that moved, 5 overdue follow-ups, 2 due today and 6 upcoming
- **R-29** `npm run seed -- --large` adds about 5,000 of each record type on top of the sample data, for checking speed by hand. The same generator feeds a backend speed test (section 7).

---

## 4. Design

### 4.1 Brand tokens

These come from the brand skill and are CSS custom properties in `frontend/src/styles/tokens.css`, the one place in the app where colors are defined. `:root` holds light mode, the default. Dark mode redefines the tokens that change under `:root[data-theme='dark']` (4.12). Components, charts and the stage constants use the tokens through `var(--...)` and never write a color of their own.

```css
:root {
  /* brand: the same in both modes */
  --sea-green: #06D6A0;
  --marigold:  #FFC145;
  --coral:     #F78C6B;
  --cerulean:  #118AB2;
  --raspberry: #EF476F;
  --midnight:  #073B4C;
  --sea-mist:  #CDD8DB;

  /* text versions of the bright colors, dark enough to read on white */
  --sea-green-ink: #047A5C;
  --marigold-ink:  #8A5D00;
  --coral-ink:     #B4502F;
  --raspberry-ink: #C42350;
  --raspberry-tint: #FDE6EC;  /* behind form errors */

  /* surfaces */
  --page:    #F0F4F5;
  --panel:   #FFFFFF;
  --field:   #FFFFFF;  /* inputs, comboboxes, the pager menu */
  --control: #FFFFFF;  /* secondary buttons */
  --ink:     var(--midnight);
  --ink-2:   #3C6170;  /* secondary text */
  --ink-3:   #6E8A94;  /* hints, axis labels */
  --line:    #E3EAEC;  /* table row dividers, grid lines, ring tracks; never panel outlines */
  --warn-tint: #FFFAF0;  /* a field marked for attention (R-28) */

  /* selected things: the current tab, chosen chips and toggles, stage-change icons */
  --selected:    var(--midnight);
  --on-selected: #FFFFFF;
  --on-fill:     #FFFFFF;  /* white text on Cerulean, Raspberry and Midnight fills */

  --scrim: rgba(7,59,76,.32);  /* behind side panels and dialogs */
  --radius-panel: 14px;
  --radius-control: 8px;
  --shadow-panel: 0 1px 2px rgba(7,59,76,.06), 0 4px 16px rgba(7,59,76,.05);
  --shadow-lift:  0 8px 24px rgba(7,59,76,.16);
}

:root[data-theme='dark'] {
  color-scheme: dark;  /* scrollbars, date pickers and other native controls follow */

  /* lighter versions of the bright colors, to read on dark surfaces */
  --sea-green-ink: #5CF0C6;
  --marigold-ink:  #FFD37A;
  --coral-ink:     #FFB59E;
  --raspberry-ink: #FF9FB4;
  --raspberry-tint: #3A1220;

  --page:    #04232E;
  --panel:   #000000;
  --field:   #0B2A34;
  --control: #123F4F;
  --ink:     var(--sea-mist);
  --ink-2:   #9FB5BC;
  --ink-3:   #91AAB2;
  --line:    #16343E;
  --warn-tint: #3D2E10;

  --selected:    var(--sea-mist);
  --on-selected: var(--midnight);

  --scrim: rgba(0,0,0,.6);
  --shadow-panel: 0 1px 2px rgba(0,0,0,.5);
  --shadow-lift:  0 8px 24px rgba(0,0,0,.7);
}
```

A few single-purpose tokens sit beside these in `tokens.css`: the stage colors (4.2), the revenue panel's colors (below), and the faint Sea Green wash behind a drop spot and the chart hover band, each with a light and a dark value.

- **Fonts**: Instrument Sans for headings and body, JetBrains Mono for every number, amount, date and id (tabular figures), and Instrument Serif only for the dashboard greeting line. They're bundled with the app (Fontsource packages, `font-display: swap`), so they work with no internet.
- **Type scale**: 28/600 for page titles, 18/600 for panel titles, 14/400 for body and table text, 12/500 uppercase with 0.04em tracking for column headings and KPI labels, and 32/500 JetBrains Mono for KPI figures.
- **Panels**: `--panel` (white in light mode, black in dark mode), `--radius-panel`, `--shadow-panel` and no border. Never a coloured edge on one side, and never a rule across the top of the page.
- **Buttons**: primary is Sea Green with Midnight text, secondary is `--control` with `--ink` text, and danger is Raspberry with `--on-fill` text. All are 36px high and look the same in both modes apart from the secondary button.
- **Gradients**: none, except a soft Sea Green fill under the revenue line on the dashboard.
- **The revenue panel**: the dashboard's revenue panel (4.9) is Midnight with Sea Mist text (`#8FB0BA` for secondary text) and white figures. Its inner tiles are `rgba(255,255,255,.06)`, and its chart grid lines are `rgba(205,216,219,.12)`. It looks the same in both modes. In light mode it's the only dark surface in the app. In dark mode it stands out as the one Midnight surface among black panels.

The approved look for light mode is `docs/mockups/final-dashboard.html` and `docs/mockups/final-pipeline.html`, with screenshots `final-dashboard.png` and `final-pipeline.png` beside them. For dark mode it's `docs/mockups/dark-dashboard.html` and `docs/mockups/dark-pipeline.html`, with their screenshots. They're the visual reference for the build. The other mockups in that folder (A, B and C) are the options the light look was chosen from.

### 4.2 Stage colors

Won and Lost are fixed by meaning. The four open stages use the rest of the palette in brand order. Each stage has three tokens in `tokens.css`: its color, the text on it, and a tint for the initials square on pipeline cards (4.8).

| Stage       | Color                    | Text on it | Tint, light | Tint, dark |
|-------------|--------------------------|------------|-------------|------------|
| New         | Cerulean `#118AB2`       | white      | `#D3ECF4`   | `#0E3A48`  |
| Qualified   | Marigold `#FFC145`       | Midnight   | `#FFEFC9`   | `#3D2E10`  |
| Proposal    | Coral `#F78C6B`          | Midnight   | `#FDE3DA`   | `#3E2219`  |
| Negotiation | Midnight `#073B4C`; in dark mode light Midnight `#7FB3C4` | white; in dark mode Midnight | `#CFDDE2` | `#1C3A44` |
| Won         | Sea Green `#06D6A0`      | Midnight   | `#CDF5EA`   | `#0B3B2E`  |
| Lost        | Sea Mist `#CDD8DB`       | Midnight   | `#E8EEF0`   | `#1E2A2E`  |

Negotiation is the only stage whose color changes with the mode, because Midnight can't be seen on a dark page. Initials on a dark tint are in `--ink`.

Raspberry is kept for alerts: late deals, overdue follow-ups, the delete button and form errors. Contact statuses use pills: lead is Cerulean, qualified is Marigold and customer is Sea Green, the same in both modes.

### 4.3 Layout

```
+--------------------------------------------------------------------------+
| (o) Accountable  [Dashboard] Pipeline  Deals  Contacts  Organizations    |
|                                          [Search........] [+ New] (moon) |
+--------------------------------------------------------------------------+

  Page title
  +--------------------------------------------------------------------+
  |                       page content in panels                       |
  +--------------------------------------------------------------------+
```

- A top bar, a rounded `--panel` 16px from the top of the window, holds everything. On the left is the brand mark (a small circle in Sea Green, Marigold and Coral) with the wordmark "Accountable" in Instrument Sans 700. Next come the five sections as tabs with lucide-react line icons. On the right are the search box (on a `--page` background), the "New deal" button and the mode toggle (R-30). Typing in the search box shows a popover with up to 5 matches each from organizations, contacts and deals, and choosing one, or pressing Enter on it, opens that record. It's the only search box on every screen, the pipeline included. The current tab is a `--selected` pill with `--on-selected` text: Midnight with white text in light mode, Sea Mist with Midnight text in dark mode.
- The top bar is the same on every screen. There's no sidebar.
- Content goes up to 1440px wide with 32px padding, designed for screens 1280px and wider. Below 1180px the tab labels hide and only their icons show, with the names as tooltips.
- **R-23** Each record has its own URL (`/contacts/42`), and so does each list's search, sort, page and filter (`/deals?q=acme&sort=value&order=desc&page=2`). Refreshing or going back keeps where you were.

### 4.4 Tables (Organizations, Contacts, Deals)

```
Deals                                               [Search deals...]  [+ New deal]
[All stages v]  [ ] Late only                                    1-25 of 312
+-------------------------------------------------------------------------------+
| NAME ^          ORGANIZATION     STAGE        VALUE      PROB.  CLOSE DATE    |
|-------------------------------------------------------------------------------|
| Fleet tracking  Northwind Log.   (Proposal)   $48,000    40%    12 Dec 2026   |
| ERP rollout     Harbor Health    (Negotiat.)  $92,500    60%    ! 03 Nov 2026 |
| ...                                                            [edit] [delete] |
+-------------------------------------------------------------------------------+
                                                       < Prev  Page 1 of 13  Next >
```

- Uses TanStack Table in manual mode, with the server doing sorting and paging (R-20).
- Typing in search waits 250ms before it asks the server, and goes back to page 1.
- Clicking a column heading sorts by it ascending, a second click sorts descending, and a third goes back to the default sort. An arrow shows which column and which way.
- Clicking a row opens the record's page. Edit and delete icon buttons show on each row when you hover over it or tab to it.
- The row for a late deal gets a small Raspberry "Late" tag beside its close date, and the date is in Raspberry ink.
- Amounts are right-aligned in JetBrains Mono.
- Under the table, a "Rows per page" menu offers 25, 50 and 100. The choice is kept in the URL (`page_size=50`) and changing it goes back to page 1.
- An empty state says what's missing and offers the add button: "No deals match "acme"." and "Clear search".
- While loading, grey rows hold the space, so the table doesn't jump.
- Contacts has status filter chips: All, Lead, Qualified and Customer. Deals has a stage menu and a "Late only" checkbox.

Columns:

- **Organizations**: name, industry, website, contacts, open deals value
- **Contacts**: name, status, organization, job title, email, phone
- **Deals**: name, organization, stage, value, probability, expected revenue, close date

### 4.5 Forms

- Add and edit open in a side panel, 480px wide, sliding in from the right over a dimmed page. The list stays visible behind it. Escape or Cancel closes it, and if anything has changed it asks first.
- Uses React Hook Form with a Zod schema that has the same rules as the server (1.6). Server errors (422) show under their fields too.
- Organization and contact are picked with searchable comboboxes that ask the server as you type, so they work with thousands of records. On the deal form, the contact list shows people at the chosen organization first.
- Changing the stage on the deal form fills in that stage's usual probability. The probability field then reads "Usual for Proposal: 40%" under it, and the user can overwrite it (R-02).
- Value is typed as a number and shown with a `$` prefix and thousands separators.
- Side panels, dialogs, popovers and the combobox menus use `--panel`, `--field` and `--ink`, over a `--scrim`, so they follow the mode.
- Contact email and organization name show the duplicate warning from R-27 under the field, in `--ink-2` with a Marigold dot. It's a warning, not an error, so it doesn't stop the save.
- Saving shows a toast at the bottom right, such as "Deal saved", and closes the panel. Toasts follow the mode.

### 4.6 Delete confirmation

A centred dialog, 420px wide:

```
Delete "Harbor Health"?

Its 6 contacts and 2 deals will be kept, with no organization.
This can't be undone.

                                   [Cancel]  [Delete organization]
```

The counts come from `delete-impact` (R-13). The delete button is Raspberry and the dialog opens with focus on Cancel.

### 4.7 Record pages

```
< Contacts
+--------------------------------------------+  +-----------------------------+
| Dana Whitfield            (Customer)       |  | Log activity                |
| Head of Operations, Northwind Logistics    |  | (Note) (Call) (Email)       |
| dana@northwind.com  .  +1 415 555 0134     |  | [What happened...         ] |
|                              [Edit] [Delete]|  | Date [21 Nov 2026]          |
+--------------------------------------------+  | Follow up [        ] (opt.) |
+--------------------------------------------+  |               [Log activity]|
| Timeline                                   |  +-----------------------------+
|  o Call . 20 Nov 2026                      |  +-----------------------------+
|    Walked through the proposal...          |  | Deals                       |
|    Follow up 25 Nov  [ ] done              |  | Fleet tracking  $48,000     |
|  o Moved from Proposal to Negotiation      |  | Proposal . closes 12 Dec    |
|  ...                                       |  +-----------------------------+
+--------------------------------------------+
```

- The page has two columns: the main record and its timeline on the left (about two-thirds), and linked records with the log form on the right.
- **Organization**: header with website and industry, then panels for its contacts and its deals with open value and expected revenue. No timeline, since activities belong to contacts and deals.
- **Contact**: header with status pill, organization link, email (mailto) and phone, then the timeline, the log form and the deals where they're the main contact.
- **Deal**: header with stage pill, value, probability, expected revenue and close date (Raspberry with "Late" when late), and links to the organization and main contact, then the timeline and the log form.
- **Timeline**: newest first. Each entry has an icon for its type (note, call, email, and an arrow for a stage change, on a `--selected` circle), the date and time, and the description. A follow-up date with a done checkbox shows below, in Raspberry when overdue. Stage-change entries are in muted text with no edit or delete. Other entries can be edited in place and deleted. On a contact's page, entries from their deals carry a small link with the deal's name.
- **R-24** Logging an activity adds it to the top of the timeline straight away and refreshes the dashboard data.

### 4.8 Pipeline

Reference: `docs/mockups/final-pipeline.png`, and `docs/mockups/dark-pipeline.png` for dark mode.

```
Pipeline          [OPEN PIPELINE $1,240,000] [EXPECTED $431,400] [OPEN DEALS 22]
+--------------+ +--------------+ +--------------+ +--------------+ +----------+
| o New      6 | | o Qualified 7| | o Proposal  5| | o Negotiat. 4| | o Won  22|
| (ring) $210k | | (ring) $318k | | (ring) $402k | | (ring) $310k | | $1.1M    |
|  Expected $21k| |  Exp. $63.6k| |  Exp. $161k  | |  Exp. $186k  | | [+ Add]  |
| [+ Add deal] | | [+ Add deal] | | [+ Add deal] | | [+ Add deal] | | Cloud .. |
| +----------+ | | +----------+ | | +----------+ | | +----------+ | | Invent.. |
| |SH Booking| | | |AC Treasur| | | |KM Suppli.| | | |HH ERP rol| | | View all |
| |  Seabrook| | | |  Alder   | | | |  Keystone| | | |  Harbor  | | +----------+
| |  $77,000 | | | |  $71,000 | | | | $100,000 | | | | $92,500  | | | o Lost 13|
| |   20 Mar | | | |   02 Feb | | | |   08 Jan | | | |Late 03Nov| | | $480k    |
| +----------+ | | +----------+ | | +----------+ | | +----------+ | | ...      |
+--------------+ +--------------+ +--------------+ +--------------+ +----------+
```

- Uses dnd-kit, with one sortable list per column and cards that can move between lists. Mouse, touch and keyboard (space to pick up, arrows to move, space to drop) all work, and screen readers hear "Moved Fleet tracking to Negotiation, position 2 of 5".
- **Board layout**: the four open stages are equal columns, at least 240px each, and the board scrolls sideways only if they don't fit. Won and Lost are stacked in one narrower column (210px) on the right. Each column is a panel. It grows with its cards up to the bottom of the window, then scrolls on its own, and its header stays put.
- **Board header**: the page title, then three small `--panel` stat chips for open pipeline value, expected revenue and the number of open deals, then search and "New deal" on the right.
- **Open column header**: a dot in the stage colour (4.2), the stage name in 15/700, and a count in a grey pill. Below them is a ring chart, 40px across, that shows the column's expected revenue as a share of its value, in the stage colour on a `--line` track. Beside the ring are the column's total value and "Expected $21k".
- **Open stage card**: sits on `--page` inside its column, with a 32px rounded square holding the organization's initials on the stage's tint (4.2): pale in light mode, deep in dark mode. Next to it are the deal name (two lines at most), the organization, and a row with the value in JetBrains Mono and the close date. A late card has a Raspberry "Late" tag and Raspberry date, with no coloured edge. A deal with no organization shows "-" in the square and "No organization".
- **Won and Lost panels**: each has a dot, name, count, total value ("Won in total") and a small "+ Add" button. Under that, the cards are compact rows (name and short value) of the first 50 deals in the column (R-21), and the panel scrolls within half the window's height. A "View all 22 in Deals" link sits at the bottom. Both panels take drops. A card dropped on one goes to the top of its list.
- While dragged, a card lifts with `--shadow-lift`, and the drop spot shows as a dashed Sea Green placeholder. A compact Won or Lost row turns into a full card while it's being dragged.
- **R-25** On drop, the card, the column totals and the board totals update straight away. The server call (3.4) then confirms them. If the call fails, the card goes back to where it was and a toast says "Couldn't move the deal. Try again."
- Dropping a Won or Lost card into an open column opens a small prompt beside the card: "Reopen Fleet tracking? New close date [21 Dec 2026]" with Cancel and Reopen (R-28). Nothing is saved, and the totals don't change, until the user picks Reopen.
- Clicking a card (without dragging) opens the deal's page.
- "+ Add" in a column opens the deal form with that stage set and its probability filled in. The new card shows at the top of the column.

### 4.9 Dashboard

Reference: `docs/mockups/final-dashboard.png`, and `docs/mockups/dark-dashboard.png` for dark mode.

```
Good afternoon.
Dashboard                                               Saturday, 21 Nov 2026
+==========================================================================+
|| Revenue won  Last 12 months                 +------------+ +------------+||
|| $1,196,000  [^ $186k in Nov, 77% vs Oct]    |OPEN PIPE.  | |EXPECTED    |||
||                                       $186k |$1.24M      | |$431.4k     |||
||                                  ___/*      |22 open deals| |value x prob|||
||        /\    __/\___/\    __/\__/           +------------+ +------------+||
||   ___/\/  \__/                              |DEALS WON   | |WIN RATE    |||
||  Dec  Jan  ...                         Nov  |4 this month| |63% [====  ]|||
||           (dark Midnight panel)             +------------+ +------------+||
+==========================================================================+
+-------------------------+ +---------------------+ +----------------------+
| Pipeline funnel         | | Won and lost        | | Follow-ups           |
| \==============/ New    | |  || |  ||  |||  ... | | [Overdue 5][Today 2] |
|  \============/ Qualif. | |  D J F M A M J J .. | | [Upcoming 6]         |
|   \==========/ Proposal | |                     | | ( ) Send revised quote|
|    \========/ Negotiat. | |                     | |     ERP rollout  3 d |
|     [======] Won        | |                     | | ( ) Chase signed SOW |
+-------------------------+ +---------------------+ +----------------------+
+--------------------------------------------------------------------------+
| Recent activity                                                          |
| (>) Moved Policy admin...     (o) Walked Dana through...  (>) Moved Cloud |
| (o) Sent the revised...       (o) Procurement needs...    (o) Intro call.. |
+--------------------------------------------------------------------------+
```

- **Heading**: the greeting in Instrument Serif at 22px in `--ink-2`, changing with the time of day and with no exclamation mark. Under it is the page title "Dashboard", and today's date sits on the right.
- **Revenue panel**: the Midnight panel from 4.1, the same in both modes, full width with an 18px radius. The left part (about 60%) has "Revenue won", "Last 12 months", the 12-month total in 40px JetBrains Mono, and a badge such as "$186k in Nov, 77% vs Oct" with an arrow. The badge is Sea Green on a translucent Sea Green fill when revenue is up, and Raspberry when it's down. Below that is a Recharts area/line chart in Sea Green with a soft fill, months on the x axis, short dollar labels on the y axis, and the latest value labelled at the last point. Hovering shows the month, revenue and deals won.
- **Headline tiles**: four tiles in a 2 x 2 grid inside the right part of the dark panel. They are open pipeline (with the number of open deals), expected revenue ("Value x probability"), deals won this month, and win rate over 90 days, which has a thin Sea Green progress bar.
- **Middle row**: three panels side by side.
  - **Pipeline funnel**: an SVG funnel of stacked trapezoids, one per stage from New to Won, in the stage colours (4.2). Each one's top edge is as wide as its stage's value compared with New, and its bottom edge as wide as the next stage's, so the shape narrows smoothly. Won, the last, is a rectangle. To the right of each piece are the stage name (13/600, `--ink`) and its value (`--ink-2`), plus the share kept from the stage above ("$1.81M . 85%"). Hovering a piece shows the value and the number of deals, and clicking it opens the Deals list filtered to that stage. The figures come from `funnel` in 3.5.
  - **Won and lost**: grouped bars for the last 12 months, Sea Green for won and Sea Mist for lost, with one-letter month labels and a legend. In dark mode the lost bars are a muted slate, `#4A6670`, so they don't outshine the won bars on black.
  - **Follow-ups**: a small tab switch at the top right shows Overdue, Today and Upcoming with their counts. It opens on Overdue when there are any, then Today, then Upcoming. Each item has a round checkbox, the description, the linked record with its icon, and the time on the right: Raspberry "3 days" under Overdue, Marigold-ink "Today", or the date. Ticking an item fades it out (R-15). An empty tab says "Nothing overdue", "Nothing due today" or "No follow-ups due in the next 14 days". The list is about five rows tall, and a longer one scrolls inside the panel, so the funnel and the won and lost chart beside it keep their height. The scroll area is labelled (for example "overdue follow-ups") and can be reached with the keyboard.
- **Recent activity**: a full-width panel with the 9 newest entries in three columns. Each has a round icon (`--selected` with an `--on-selected` arrow for stage changes, grey for notes, calls and emails), the description, and the linked record with relative time ("2h ago", "Yesterday").
- Charts follow the `dataviz` skill: no 3D, no pie charts, light grid lines in `--line`, and axis text in `--ink-3`. Chart colors come from the tokens, so the charts and their tooltips follow the mode.
- **R-26** The dashboard asks for its data again whenever a deal, activity or follow-up changes elsewhere in the app (TanStack Query invalidation), so marking a deal won or adding a follow-up shows up on it when you come back.

### 4.10 Tone

- Labels are short and plain: "New deal", "Log activity", "Delete contact" and "Close date".
- Messages say what happened: "Deal saved", "Contact deleted" and "Couldn't save. Check the fields marked in red." No exclamation marks.
- Money always has its currency (R-05), and dates read as `21 Nov 2026`.

### 4.11 Accessibility

- Text meets WCAG AA contrast in both modes. That's why the `-ink` colors exist, with a darker set for light mode and a lighter set for dark mode.
- Known exceptions, the same in both modes and not changed by dark mode: white text on Raspberry (3.62:1) and on Cerulean (3.96:1), and light mode's `--ink-3` (3.31:1). A later change can fix them.
- Every control can be used by keyboard, with a visible focus ring (2px Cerulean) in both modes.
- Status, stage and late tags carry text, so they don't rely on colour alone.

### 4.12 Light and dark mode

- **R-30** Every page has a mode toggle: a 36px icon button (lucide-react) at the far right of the top bar, after "New deal". It shows a moon in light mode and a sun in dark mode, and its label and tooltip read "Switch to dark mode" or "Switch to light mode". Clicking it switches the whole app straight away, with no reload. Anything open at the time, such as a toast or the search popover, switches too. Side panels and dialogs are modal, so the toggle can't be reached while they are open.
- **R-31** Light mode is the default. The choice is saved in the browser's localStorage under `accountable-theme`, as `light` or `dark`, and nothing is sent to the server. A small inline script in `index.html` reads it and sets `data-theme` on `<html>` before the first paint, so a dark page never flashes light on load. If the value is missing, can't be read or is anything else, the app uses light mode. The device's own dark mode setting is ignored. A different browser, or one with its data cleared, starts in light mode.
- **R-32** Light mode looks exactly as it did before dark mode was added, apart from the toggle.
- Switching mode only changes the `data-theme` attribute. Every color comes from the tokens (4.1), so pages, panels, tables, forms, dialogs, toasts, charts and the pipeline board all follow it with no colour rules of their own.

---

## 5. Frontend structure

```
frontend/src/
  api/          typed fetch client and one module per resource
  components/   Panel, Button, Pill, DataTable, SidePanel, ConfirmDialog, Timeline, ...
  features/
    dashboard/  organizations/  contacts/  deals/  pipeline/  activities/
  lib/          money and date formatting, stage constants, reading and saving the mode
  styles/       tokens.css (both modes), base.css
  App.tsx, main.tsx, routes.tsx
frontend/index.html   the inline script that applies the saved mode before the first paint (R-31)
```

Libraries: React Router (routes and URL state), TanStack Query (server data and invalidation), TanStack Table, React Hook Form with Zod, dnd-kit, Recharts, lucide-react, and Sonner for toasts. Stage names and probabilities are in one constants module that mirrors the backend's.

## 6. Backend structure

```
backend/accountable/
  main.py         FastAPI app, routers, startup seeding
  db/             schema.py, engine.py (SQLite path, PRAGMA foreign_keys)
  rules/          stages.py (probabilities, R-02/R-03), money.py, follow_ups.py
  repos/          one module per table, SQLAlchemy Core queries only
  routers/        organizations, contacts, deals, activities, pipeline, dashboard
  seed/           sample data generator and `python -m accountable.seed`
backend/tests/
```

- The database file is `data/accountable.db`, which git ignores. Tests set `ACCOUNTABLE_DB` to a temporary file.
- The business rules are plain functions in `rules/` with no database, so they're easy to unit test.
- Vite sends `/api` to the backend on port 8000. The frontend runs on port 5173.

---

## 7. Testing

| Layer          | Tool        | Covers                                                                                           |
|----------------|-------------|--------------------------------------------------------------------------------------------------|
| Backend unit   | pytest      | R-01 to R-04, R-06, R-14 rules; required fields (R-16, R-17); position maths (R-19)              |
| Backend API    | pytest + FastAPI TestClient on a temp DB | deletes (R-10 to R-12), delete impact counts, stage-change entries (R-08, R-09), reopening (R-28), duplicates (R-27), list search/sort/paging (R-20), pipeline totals, dashboard figures against known data, seeding (R-22) |
| Backend speed  | pytest on a temp DB loaded with the large data set (R-29) | each list (searched, sorted, last page), the pipeline and the dashboard answer in under 300 ms; marked `slow` but still run by `npm test` |
| Frontend unit  | Vitest + Testing Library | money and date formatting, follow-up grouping, form validation, probability auto-fill, reading and saving the mode with its fallback to light (R-31) |
| End to end     | Playwright Test with installed Chrome | the flows below, with a fresh seeded test database each run                  |

End-to-end flows:

1. The app opens on the dashboard and every chart and panel has data.
2. Add, search, sort, edit and delete an organization, a contact and a deal, check that the delete dialog shows the counts, and check that changes survive a reload.
3. Filter contacts by status.
4. Drag a deal to another column, and check the stage, probability, column totals, timeline entry and deals table. Reorder within a column, reload, and check the order is kept.
5. Add a deal from a pipeline column.
6. Log an activity with a follow-up on a contact, see it on the dashboard, tick it done, and see it leave.
7. Mark a deal won, and see this month's won revenue go up.
8. No errors in the browser console on any page.
9. The app opens in light mode. The toggle switches it to dark mode and back, and the choice is kept after a reload (R-30, R-31).

`npm test` runs every layer and fails if any test fails. Passing tests isn't enough on its own: before a change is called done, a person tries every affected screen in a real browser, the way a salesperson would, with no errors in the console.

---

## 8. Decisions

Choices the product owner confirmed, with their dates. On 2026-11-21:

- Deals that lose their organization keep working, and need one picked again only when the deal form is saved (R-18).
- Closing a deal moves a future close date to today (R-03). Reopening a closed deal asks for a new close date (R-28).
- Activities on a deal also show on its main contact's timeline (3.2).
- Stage-change entries can't be edited or deleted (R-08).
- Values are whole dollars, and $0 is allowed (R-17).
- Possible duplicate contacts and organizations get a warning, and can still be saved (R-27).
- Won and Lost columns show their first 50 deals with a link to the rest (R-21). They're ordered by position like the others, and start with the latest close dates first (changed 2026-11-24, below).
- The funnel counts the value at a stage or later, by current stage, leaving out Lost (3.5).
- The dashboard figures, 12-month charts and greeting are as in 4.9. Follow-ups more than 14 days away show only in timelines.
- The stage colours are as in 4.2, and forms open in a side panel (4.5).
- The look comes from the mockups. The dashboard follows mockup B with mockup C's funnel, and the pipeline follows mockup C. The whole app uses mockup B's top navigation bar, so there's no sidebar (4.3, 4.8, 4.9).
- Large data command with an automated speed test (R-29). Rows per page 25, 50 or 100. Phone numbers stored as typed.

On 2026-11-24:

- Fonts are bundled with the app, so it works with no internet (4.1).
- Won and Lost are ordered by position like every other column, so a dropped card stays at the top. The sample data starts them with the latest close dates first (R-21, 4.8).
- The top bar search shows up to 5 matches each from organizations, contacts and deals, and is the only search box in the app (4.3).

On 2026-11-29:

- Dark mode, with light mode as the default. The choice is kept in the browser's localStorage, with no backend change, and is applied before the first paint (R-31).
- The toggle is a sun and moon icon button at the far right of the top bar (R-30).
- Dark mode uses the brand skill's dark surfaces: a `#04232E` page with black panels and cards (4.1).
- Dark mockups of the dashboard and pipeline are approved before the build (4.1).
