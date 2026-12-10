# EventHub

This is my submission for the Addon Shareware full-stack assignment. EventHub is a small event registration platform. An organization signs up, creates an event, builds its landing page and registration form without writing code, adds free ticket types, and shares a public link. People register through that link, get a confirmation email with a QR ticket, and the organizer sees everyone on a dashboard. There's also a basic admin panel for moderating the platform.

## Why I picked this stack

I went with MERN because I already know JavaScript well, so I could use one language for the whole project.

- **React 19 + Vite 6 + Tailwind 4.** Vite is fast to start and rebuild, and with Tailwind I could make the pages responsive without pulling in a big UI library.
- **Express 5.** It's small and easy to follow. Version 5 also sends errors from async routes to the error handler, so I didn't need try/catch in every route.
- **MongoDB (Atlas) + Mongoose.** This was the main decision. Every event has its own form fields and its own landing page sections, so storing them as nested arrays inside the event document is much simpler than spreading them across a bunch of SQL tables. I looked at Prisma but stayed with Mongoose because I know it better.
- **JWT + bcrypt** for login. Nodemailer handles email (I tested with a Mailtrap sandbox), multer handles image uploads, and the `qrcode` package draws the ticket QR in the browser.

## Running it locally

You need Node 20+ and a MongoDB database. A free Atlas cluster works fine; just remember to add your IP under Network Access.

```bash
# backend
cd server
npm install
cp .env.example .env     # fill in MONGO_URI, JWT_SECRET, and optionally the SMTP values
npm run seed             # optional: creates a demo org, event and a few registrations
npm run dev              # runs on http://localhost:5000

# frontend (second terminal)
cd client
npm install
npm run dev              # runs on http://localhost:5173 and proxies /api to the backend
```

To run the API tests, keep the server running and run `npm test` inside `server/`. There are 23 of them, covering validation, one org trying to reach another org's data, seat limits, and the admin routes.

**Email:** if the SMTP values in `.env` are empty, the app just prints the email to the server console so nothing breaks. For the demo I used Mailtrap's sandbox (host `sandbox.smtp.mailtrap.io`, port 587), so every confirmation email lands in the Mailtrap inbox and nothing goes to real people.

> A small note from my setup: my project folder has an `&` in its path, and that broke npm's `.bin` shortcuts on Windows. That's why the npm scripts call `node node_modules/...` directly. It works the same on any machine.

## Logins for testing

| Who | Where | Email | Password |
|---|---|---|---|
| Demo organization (after `npm run seed`) | `/login` | demo@eventhub.com | Demo@1234 |
| Platform admin | `/admin` | whatever you set as `ADMIN_EMAIL` / `ADMIN_PASSWORD` in `.env` (the example file uses admin@eventhub.com / Admin@123) | |

The seeded public event is at `/event/techfest-2027`.

## Database design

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

Some reasoning behind the schema:

- **The landing page and form fields live inside the event document.** They belong to exactly one event and are always loaded with it, so a separate collection didn't make sense.
- **Ticket categories have their own collection** because of seat booking. I book a seat with one atomic update (`sold < quantity` → `$inc sold by 1`), so two people can't both get the last seat.
- **Registrations have their own collection** because there can be a lot of them. I copy name, email and phone out of the answers so they're easy to search; everything else goes in `answers`.
- Each registration also stores `organization`, so the dashboard can count registrations without joins.

## Security

- Passwords are stored as bcrypt hashes, and the hash is removed before any response goes out.
- Every organizer route loads the event with both the event id and the logged-in org id (`findMyEvent`). If you try to open another org's event, you get a 404. This check happens on the server, not only in the UI.
- All input is validated on the server, including every answer on the public registration form. The same rules run in the browser for faster feedback.
- Deactivated orgs can't log in, and their existing tokens stop working too. Admin and organizer tokens are separate.
- Uploads accept images only, up to 5 MB, saved under random file names.
- Secrets stay in `.env`, which is git-ignored. Only `.env.example` is committed.

## What's done

All the core requirements:

1. Org sign-up (with logo), login and logout, with each org's data kept separate
2. Dashboard with total and active events, total registrations, upcoming and past events, and recent registrations
3. Event creation as a 4-step wizard, plus editing
4. Landing page builder: banner and logo upload, heading, highlights, colors, font, 8 section types you can add, hide, remove and drag to reorder, and a live preview
5. Form builder with 9 field types, required toggles, options and reordering (name and email are always included)
6. Ticket categories with seat counts, an optional overall limit and registration open/close dates. Registrations stop automatically when the event is full or the window closes
7. A readable public URL (`/event/your-event-name`), and you can publish, unpublish, close or reopen registrations
8. Registration with a unique ID (`EVT-XXXXXXXX`), a confirmation page and a confirmation email
9. A per-event dashboard with stats, seats left per ticket, a participant list with search and filters, a details popup and CSV export

Bonus items I added:

- An admin panel where you can see every org and event, deactivate orgs, and take events down or restore them
- A QR code ticket page you can print or download
- Two landing page templates, drag-and-drop sections, an image gallery and a video link
- A registrations-over-time chart and custom validation rules (min/max length, number ranges)
- API tests

## What I skipped / known issues

- I didn't build a file upload field for the registration form. I ran out of time and chose to polish the main flow instead.
- Images are saved to the server's disk. That's fine locally, but free hosts like Render wipe the disk when you redeploy. Cloudinary or S3 would fix this.
- There is only one admin, and its login comes from `.env`, not the database.
- The login token is kept in `localStorage`. An httpOnly cookie would be safer.

## Assumptions I made

- All tickets are free, and one registration takes one seat.
- An email address can register only once per event.
- Name and email are always required, since the confirmation email needs them. Phone is required by default but the organizer can turn that off.
- "Active events" means events that are published and haven't happened yet.
- If max registrations is 0, only the ticket quantities limit sign-ups.
- A cancelled event keeps its public page, which says it's cancelled, but stops taking registrations. Draft events aren't public at all.
- An event needs at least one ticket category before it can be published.
- Event times are saved exactly as the organizer types them, in their local time.
