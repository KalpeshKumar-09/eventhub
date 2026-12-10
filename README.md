# EventHub – Event Management & Registration Platform

Organizations sign up, create events, design a public landing page without code, build a custom registration form, set free ticket categories, publish a public link, and manage participants from a dashboard. A platform admin can moderate organizations and events.

## Tech stack and why

| Part | Choice | Why |
|---|---|---|
| Frontend | React 19 + Vite 6, React Router, Tailwind CSS 4 | Component-based UI with fast dev server; Tailwind makes responsive layouts quick without a heavy UI kit |
| Backend | Node.js + Express 5 | Same language on both sides; Express 5 forwards async errors to the error handler automatically |
| Database | MongoDB (Atlas) + Mongoose | Each event has a **different** form and landing page. Storing form fields and page sections as nested documents fits MongoDB naturally, with no extra tables or JSON columns |
| Auth | JWT + bcrypt | Stateless login token; passwords stored only as bcrypt hashes |
| File storage | Local disk via Multer (`server/uploads`) | Simplest option, no account needed |
| Email | Nodemailer (Gmail SMTP / Mailtrap) | Works with any SMTP provider; if SMTP is not configured the email is logged to the console |
| QR codes | `qrcode` (browser) | Pure JavaScript, generates the ticket QR image on the client |

## Project structure

```
server/
  src/
    index.js            app setup, routes, error handler
    db.js               MongoDB connection
    models/             Organization, Event, TicketCategory, Registration
    middleware/         auth (JWT), upload (Multer)
    routes/             auth, events, tickets, registrations, public, dashboard, uploads, admin
    utils/              validation, slug, defaults, registration status, email
    seed.js             demo data
  tests/api.test.js     end-to-end API tests (node:test)
client/
  src/
    pages/              one file per screen
    components/         UI kit, layout, ImagePicker, DynamicForm
    components/landing/ EventPage renderer, section components, section editors
    lib/                api client, formatting, answer validation
```

## Run locally

Requirements: Node.js 20+ and a MongoDB database (free MongoDB Atlas cluster, or local MongoDB).

```bash
# 1. Backend
cd server
npm install
cp .env.example .env        # then set MONGO_URI and JWT_SECRET
npm run seed                # optional: demo org, event and registrations
npm run dev                 # http://localhost:5000

# 2. Frontend (new terminal)
cd client
npm install
npm run dev                 # http://localhost:5173  (proxies /api to :5000)

# 3. Tests (server must be running)
cd server
npm test
```

**Atlas note:** in Atlas → Network Access, allow your IP (or `0.0.0.0/0` for deployment), and use a URL like
`mongodb+srv://USER:PASS@cluster0.xxxxx.mongodb.net/eventhub`.

### Environment variables
See [server/.env.example](server/.env.example) and [client/.env.example](client/.env.example). `.env` files are git-ignored.

## Test credentials

| Role | URL | Email | Password |
|---|---|---|---|
| Organization (after `npm run seed`) | `/login` | demo@eventhub.com | Demo@1234 |
| Platform admin | `/admin` | admin@eventhub.com | Admin@123 (set in `.env`) |

Demo public page: `/event/techfest-2027`

## Database schema

```mermaid
erDiagram
  ORGANIZATION ||--o{ EVENT : creates
  EVENT ||--o{ TICKET_CATEGORY : has
  EVENT ||--o{ REGISTRATION : receives
  TICKET_CATEGORY ||--o{ REGISTRATION : "booked as"
  ORGANIZATION ||--o{ REGISTRATION : owns

  ORGANIZATION {
    ObjectId _id
    string name
    string email UK
    string phone
    string passwordHash
    string logo
    string description
    bool isActive
  }
  EVENT {
    ObjectId _id
    ObjectId organization FK
    string slug UK
    string name
    string category
    date date
    string startTime
    string endTime
    string mode "online | offline"
    string venue
    string status "draft | published | cancelled"
    bool registrationsClosed
    bool takenDown
    number maxRegistrations
    number registrationCount
    date registrationStart
    date registrationEnd
    object landing "template, heading, highlights, theme, sections[]"
    array formFields "key, label, type, required, options, min, max"
  }
  TICKET_CATEGORY {
    ObjectId _id
    ObjectId event FK
    string name
    number quantity
    number sold
  }
  REGISTRATION {
    ObjectId _id
    string registrationId UK
    ObjectId event FK
    ObjectId organization FK
    ObjectId ticketCategory FK
    string ticketName
    string name
    string email
    string phone
    object answers "fieldKey -> value"
  }
```

Design notes:
- **Landing page and form are embedded in the event** because they are always read together with it and belong to only that event.
- **Ticket categories are a separate collection** so seats can be booked with one atomic update: `findOneAndUpdate({ sold < quantity }, { $inc: { sold: 1 } })`. Two people can never take the last seat.
- **Registrations are a separate collection** because they grow without limit. `name`, `email` and `phone` are copied out of `answers` so they can be searched and indexed; every other answer is stored in `answers`.
- `organization` is stored on registrations too, so the dashboard counts can be done without joins.

## Security
- Passwords hashed with bcrypt; the hash is never returned (removed in `toJSON`).
- Every organizer route loads events with `findMyEvent(req)` = `{ _id, organization: req.org._id }`. Another organization's event returns **404**, enforced on the server.
- Server-side validation for sign-up, events, form builder, tickets and every registration answer (the same rules also run in the browser).
- Deactivated organizations cannot log in or use their token. Admin and organizer tokens are separate roles.
- Image uploads: images only, max 5 MB, random file names.
- Secrets only in `.env`; `.env.example` is committed.

## Features

### Completed (core)
1. Organization sign-up (with logo), login, logout, server-side data isolation
2. Dashboard: total / active events, total registrations, upcoming and past events, recent registrations, create-event button
3. Step-by-step event wizard (basics → date & place → organizer → media), edit event
4. Landing page builder: heading, subheading, highlights, colors, font, 8 section types, add / remove / hide / reorder, live preview and full-page preview
5. Form builder: 9 field types, required toggle, options, preset fields, reorder; name and email are locked
6. Ticket categories with seats, event-wide limit, registration open/close dates, remaining seats on the public page, auto-stop when full or ended
7. Readable unique public URL `/event/:slug`, publish / unpublish / close / reopen registrations
8. Registration: all answers saved, unique ID (`EVT-XXXXXXXX`), chosen ticket stored, confirmation page, confirmation email
9. Event dashboard: totals, per-ticket bars, seats remaining, participant list, full details popup, search, ticket and date filters, CSV export, edit / cancel / delete event

### Completed (bonus)
- Admin panel: separate login, all orgs and events, platform registrations total, activate/deactivate orgs, take down / restore events
- QR-code ticket page (print / download)
- Drag-and-drop section ordering
- Two templates (Classic, Modern)
- Registrations-over-time chart
- Custom validation rules (min/max length, number range)
- Multiple event images (gallery) and promo video link
- End-to-end API tests (23 tests)

### Skipped
- File-upload field type in the registration form
- Cloud file storage (local disk is used)

### Known issues / limitations
- Uploaded images are stored on the server disk. On free hosts like Render the disk is reset on redeploy; Cloudinary/S3 would fix this.
- The admin account comes from `.env` (single admin), not from the database.
- Organizer login token is kept in `localStorage`.

## Assumptions
- All tickets are free; one registration = one seat.
- One email can register only once per event.
- Name and Email are always required (needed for the confirmation email); Phone is required by default but can be changed.
- "Active events" = published and not yet past.
- If max registrations is 0, only the ticket quantities limit registrations.
- A cancelled event keeps its public page (showing "cancelled") but takes no registrations. Unpublished events are not public.
- An event must have at least one ticket category before it can be published.
- Event times are stored as entered (local time of the organizer).
