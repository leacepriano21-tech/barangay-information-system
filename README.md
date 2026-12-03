# Barangay Information System

[![CI](https://github.com/leacepriano21-tech/barangay-information-system/actions/workflows/ci.yml/badge.svg)](https://github.com/leacepriano21-tech/barangay-information-system/actions/workflows/ci.yml)

A web app for barangay staff to keep resident and household records, see population statistics at a glance, and issue printable barangay certificates.

## About

A barangay is the smallest unit of local government in the Philippines. Its hall keeps a record of every resident: who lives in which household and purok (zone), who is a registered voter, senior citizen, person with disability (PWD) or 4Ps beneficiary, and it issues documents such as a Barangay Clearance. This project is a small, complete system for that work, built with Next.js and plain JavaScript and CSS. It runs with zero setup: the data lives in JSON files and the demo is pre-loaded with fictional residents. This repository is a clean 2026 rebuild of an earlier project of mine.

All names, addresses and phone numbers in the demo data are made up.

## Features

- **Staff login with roles.** Two roles: `admin` and `staff`. Only admins can delete records, and this is enforced by the API, not just by hiding buttons.
- **Dashboard.** Totals for residents, households, registered voters, senior citizens (60+), minors (under 18) and PWDs, plus residents per purok, a male/female split and an age-group breakdown, drawn as plain CSS bar charts.
- **Residents.** Search by name (ignores case and accents, so "pena" finds "Peña"), filter by purok, sex, voter status and civil status, paginated list, add and edit forms with validation, a profile page, and admin-only delete with a confirmation dialog. Age is always calculated from the birthdate, never stored.
- **Households.** Every household with its head of family and members. A resident can start a new household from the resident form; changing or removing the head keeps the records consistent, and empty households are removed.
- **Certificates.** Issue a **Barangay Clearance** or **Certificate of Residency** for any resident, then print it on an A4 layout (`@media print` hides the app around it). Each certificate gets a control number (for example `BC-2026-0001`) and is logged with who issued it, when, and for what purpose. The log keeps a snapshot of the printed details, so a reprint always matches the original.
- **Responsive and accessible.** Sidebar navigation on desktop, a toggleable drawer on phones, labelled form fields with inline error messages, visible focus styles, a skip link, and a native `<dialog>` for confirmations.

## Tech stack

- [Next.js 16](https://nextjs.org/) (App Router) and React 19, in JavaScript
- Plain CSS: one global stylesheet with design tokens, plus CSS Modules for components
- Next.js route handlers (`app/api/...`) as a small JSON REST API
- JSON files in `data/` for storage, written atomically (temporary file, then rename)
- Node's built-in `crypto` for authentication (`scrypt` password hashing, HMAC-SHA256 signed session cookie)
- Node's built-in test runner (`node:test`) for unit tests, ESLint with `eslint-config-next`

The only runtime dependencies are `next`, `react` and `react-dom`.

## Getting started

You need [Node.js](https://nodejs.org/) 22 or newer (developed on Node 24) and npm.

```bash
git clone https://github.com/leacepriano21-tech/barangay-information-system.git
cd barangay-information-system
npm install
cp .env.example .env.local
npm run dev
```

On Windows PowerShell, use `Copy-Item .env.example .env.local` for the second step.

Open <http://localhost:3000> and sign in with one of the demo accounts below. Before showing the app to anyone else, open `.env.local` and set `SESSION_SECRET` to a long random string (the file explains how to generate one).

To run the production build instead:

```bash
npm run build
npm run start
```

To put the demo data back the way it was, run `npm run seed`.

## Demo accounts

> **Demo only.** These usernames and passwords are published in this README. Change them before using the system with real data.

| Username | Password     | Role  | Can do                                                                |
| -------- | ------------ | ----- | --------------------------------------------------------------------- |
| `admin`  | `Admin@2026` | admin | Everything, including deleting residents                              |
| `staff`  | `Staff@2026` | staff | View, add and edit residents; view households; issue certificates; no deleting |

To change a password, run `npm run hash-password`, type the new password, and paste the printed hash into the `passwordHash` field of `data/users.json` (and `data/seed/users.json` if `npm run seed` should keep it).

## Available scripts

| Command                 | What it does                                                         |
| ----------------------- | -------------------------------------------------------------------- |
| `npm run dev`           | Start the development server on <http://localhost:3000>              |
| `npm run build`         | Create a production build                                            |
| `npm run start`         | Serve the production build                                           |
| `npm run lint`          | Lint the project with ESLint                                         |
| `npm test`              | Run the unit tests with `node:test`                                  |
| `npm run seed`          | Reset `data/*.json` to the demo data in `data/seed/`                 |
| `npm run hash-password` | Print a salted scrypt hash for a new password                        |

GitHub Actions runs `npm run lint`, `npm test` and `npm run build` on Node 22 and 24 for every push to `main` and every pull request ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)).

## Project structure

```text
barangay-information-system/
├── app/
│   ├── (app)/                  # signed-in pages, wrapped in the sidebar layout
│   │   ├── layout.js           # checks the session, renders AppShell
│   │   ├── page.js             # dashboard (/)
│   │   ├── not-found.js
│   │   ├── residents/          # list, new, [id] profile, [id]/edit
│   │   ├── households/         # list, [id]
│   │   └── certificates/       # issue form + log, [id] printable certificate
│   ├── api/
│   │   ├── auth/               # login, logout
│   │   ├── residents/          # GET, POST; [id]: GET, PUT, DELETE (admin)
│   │   ├── households/         # GET; [id]: GET
│   │   ├── certificates/       # GET, POST
│   │   └── dashboard/          # GET statistics
│   ├── login/                  # sign-in page and form
│   ├── globals.css             # design tokens, layout, forms, tables, print rules
│   ├── icon.svg
│   ├── layout.js
│   └── not-found.js
├── components/                 # AppShell, ResidentForm, CertificateDocument, Charts, ...
├── lib/
│   ├── store/                  # JSON-file data access (db.js does the atomic writes)
│   ├── age.js                  # dates, age calculation, age groups
│   ├── auth.js                 # session helpers for pages and route handlers
│   ├── constants.js            # puroks, civil statuses, certificate types, placeholder officials
│   ├── format.js               # names and dates for display
│   ├── households.js           # head-of-household rules
│   ├── http.js                 # JSON error responses, safe redirects
│   ├── ids.js                  # sequential ids such as R-0027
│   ├── password.js             # scrypt hash / verify
│   ├── residents.js            # search, filters, pagination
│   ├── session.js              # signed session tokens
│   ├── stats.js                # dashboard numbers
│   └── validation.js           # resident and certificate validation (shared by forms and API)
├── data/
│   ├── seed/                   # demo data used by `npm run seed`
│   └── *.json                  # working data read and written by the app
├── scripts/                    # seed.js, hash-password.js
├── tests/                      # node:test unit tests for lib/
├── proxy.js                    # blocks every request without a valid session
├── .env.example
├── eslint.config.mjs
├── jsconfig.json
├── next.config.mjs
└── package.json
```

Files in `lib/` import each other with relative paths and `.js` extensions, so the tests can load them directly in Node without a build step.

## How authentication and roles work

Passwords are stored as salted `scrypt` hashes, never in plain text. Signing in sets an `httpOnly`, `SameSite=Lax` cookie that holds the user's id, name and role plus an HMAC-SHA256 signature made with `SESSION_SECRET`; changing any part of the cookie invalidates it, and it expires after 8 hours. `proxy.js` (the Next.js 16 name for middleware) turns away every request without a valid session (401 for the API, a redirect to `/login` for pages), and each route handler checks the session again and the role where it matters: `DELETE /api/residents/:id` answers 403 for anyone who is not an admin.

Known limits, as this is a demo: sessions are stateless, so signing out clears the cookie but cannot revoke a copied token before it expires; there is no login rate limiting; and JSON-file storage is meant for a single small server, not for several instances at once.

## Data model

**Resident** (`data/residents.json`)

| Field | Notes |
| --- | --- |
| `id` | `R-0001`, assigned by the server |
| `firstName`, `middleName`, `lastName`, `suffix` | letters, spaces, `.`, `'` and `-`; suffix is one of Jr., Sr., II–V |
| `sex` | `Male` or `Female` |
| `birthdate` | `YYYY-MM-DD`, a real date, not in the future; age is calculated from it |
| `civilStatus` | Single, Married, Widowed, Separated or Annulled |
| `purok` | Purok 1 to Purok 6 |
| `householdId` | an existing household, or a new one created on save |
| `address` | house number and street |
| `contactNumber` | optional Philippine mobile number, stored as `09XX-XXX-XXXX` |
| `occupation` | optional |
| `registeredVoter`, `pwd`, `fourPs` | booleans |
| `dateRegistered` | `YYYY-MM-DD`, defaults to today, not before the birthdate |

**Household** (`data/households.json`): `id` (`HH-001`), `headId` (a resident id or `null`), `dateRegistered`. Members are the residents whose `householdId` matches.

**Certificate** (`data/certificates.json`): `id`, `controlNo`, `type` (`clearance` or `residency`), `purpose`, `residentId` (set to `null` if the resident is later deleted), a `resident` snapshot of the printed details, `issuedAt`, and `issuedBy`.

**User** (`data/users.json`): `id`, `username`, `name`, `role` (`admin` or `staff`), `passwordHash`.

The letterhead uses the placeholder "Barangay Sample, Butuan City" and placeholder official names, all set in `lib/constants.js`.

## License

[MIT](LICENSE)

## Author

**Lea Fee A. Cepriano** — Software Developer
LinkedIn: <https://www.linkedin.com/in/leafeecepriano/>
