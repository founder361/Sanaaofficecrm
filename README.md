# Sanaa Office CRM

An original Trello/Monday-inspired CRM and work-management app for Sanaa Office employees.

This starter is intentionally built with **Node.js core modules only**. There is no npm dependency install step, so the app can run immediately on any machine with Node.js 18+.

## What is included

- Employee login and session tokens
- Employee directory with roles: `admin`, `manager`, `staff`
- Kanban work boards with drag-and-drop cards
- Monday-style task table view
- Boards, columns, cards, assignees, priorities, due dates, progress, tags, checklists, and comments
- CRM accounts, contacts, leads, lead conversion, deals, pipeline stages, owners, probability, value, and close dates
- Dashboard with open tasks, overdue work, lead count, deal count, weighted pipeline, won revenue, employee workload, and recent activity
- Automation toggles:
  - Sync card status to column after moving a card
  - Set progress to 100% when a card moves to Done
  - Mark a deal as Won or Lost when it enters those stages
- JSON-file persistence in `data/db.json`
- Smoke test script

## Run locally

```bash
node -v
npm start
```

Open:

```text
http://localhost:3030
```

Demo login:

```text
Email: admin@sanaa.office
Password: Sanaa@2026
```

## Run smoke test

```bash
npm run smoke
```

The smoke test starts the server on port `3099`, logs in with the demo user, loads bootstrap data, and creates a test card.

## Reset demo data

Stop the server, delete the JSON database, and start again:

```bash
rm data/db.json
npm start
```

`server.js` will recreate seeded Sanaa Office data.

## Main API routes

### Auth

- `POST /api/auth/login`
- `POST /api/auth/logout`
- `GET /api/me`
- `GET /api/bootstrap`

### Dashboard

- `GET /api/dashboard`

### Employees

- `GET /api/employees`
- `POST /api/employees`
- `PATCH /api/employees/:id`

### Boards and cards

- `GET /api/boards`
- `POST /api/boards`
- `GET /api/boards/:id`
- `POST /api/boards/:id/columns`
- `POST /api/cards`
- `PATCH /api/cards/:id`
- `DELETE /api/cards/:id`
- `POST /api/cards/:id/move`
- `GET /api/cards/:id/comments`
- `POST /api/cards/:id/comments`

### CRM

- `GET /api/crm`
- `POST /api/crm/accounts`
- `POST /api/crm/contacts`
- `POST /api/crm/leads`
- `PATCH /api/crm/leads/:id`
- `POST /api/crm/leads/:id/convert`
- `POST /api/crm/deals`
- `PATCH /api/crm/deals/:id`
- `POST /api/crm/deals/:id/comments`

### Automations and search

- `GET /api/automations`
- `PATCH /api/automations/:id`
- `GET /api/search?q=...`

## File structure

```text
sanaa-office-crm/
  server.js              Node backend, routing, auth, data persistence
  package.json           Scripts and metadata
  data/db.json           Auto-created JSON database
  public/index.html      Frontend shell
  public/styles.css      Responsive app styling
  public/app.js          Single-page app logic
  tests/smoke-test.js    Basic end-to-end smoke test
```

## Suggested production upgrades

This is a working starter, not a hardened enterprise deployment. Before using it with real client or employee data, upgrade these areas:

1. Replace JSON persistence with PostgreSQL or MySQL.
2. Add server-side schema validation with a library such as Zod or Joi.
3. Store sessions in Redis or signed HTTP-only cookies.
4. Put the app behind HTTPS.
5. Add password reset, 2FA, audit exports, and stricter role permissions.
6. Move static assets behind a build pipeline such as Vite or Next.js if you want a larger frontend team workflow.
7. Add attachments using object storage such as S3-compatible storage.
8. Add backups and database migrations.

## Branding note

The app does not copy Trello or monday.com branding or exact interface assets. It implements an original Sanaa Office workflow with similar categories of functionality: boards, tables, CRM pipeline, dashboards, and automations.
