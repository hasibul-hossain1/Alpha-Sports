# Alpha Sports

![The home page: an indoor turf under floodlights with "Book the turf" painted on the grass](docs/screenshots/home.jpg)

Alpha Sports is a booking system for a single indoor turf in Bangladesh. Online, phone, and walk-in reservations share one calendar. When staff take a booking over the phone, players checking the schedule online can see that the field is taken.

Players pay an advance online and settle the rest in cash when they arrive. Staff see the agreed price, the payments received, and the balance due on the same reservation.

[Live site](#live-site) · [Features](#features) · [Booking example](#a-friday-evening-booking) · [Design decision](#design-decision-the-database-refuses-double-bookings) · [Sign-in token](#where-the-sign-in-token-is-kept) · [Setup](#development-setup)

## The problem

A turf takes bookings by phone, at the counter, and online. When each has its own list, the same evening is sold twice, and nobody is sure who has paid. Alpha Sports keeps one calendar that refuses overlapping bookings, and one history of payments for every booking.

## Live site

| | |
| --- | --- |
| Website | [turf.hasibulhossain.dev](https://turf.hasibulhossain.dev) |
| API | [alpha-sports-turf-api.vercel.app](https://alpha-sports-turf-api.vercel.app) |

Online payment runs in the SSLCommerz sandbox, so no real money moves.

## Features

Everyone who signs up starts as a player. Only an admin can change roles. Each role signs in to its own dashboard with its own menu, and the API checks the role again on every request.

| Role | What they can do |
| --- | --- |
| Player | See the free times and prices for the next seven days. Hold a slot for 10 minutes and pay the advance through SSLCommerz. Follow upcoming games, payments, and balances. Cancel up to 24 hours before the start. |
| Staff | See the day's schedule and the cash to collect. Take phone and walk-in bookings. Search, filter, sort, and page through every booking. Record cash, complete or cancel bookings, and check risky payments. Set up slots, sports, and closed times. |
| Admin | Everything staff can do. See every payment, record refunds, and read the reports. Set special prices and opening hours. Change a user's role or suspend them. |

Accounts work with an email and password or with Google. Email verification and password reset are included.

| | |
| --- | --- |
| ![The booking page with free times in green](docs/screenshots/booking.jpg) | ![The reports page with a chart of the money received each day](docs/screenshots/reports.jpg) |
| Free times for the chosen day | Money and games for a period |

## A Friday evening booking

Rafi wants to play football on Friday evening. He finds a 90-minute slot and pays the advance online.

| Stage | What happens | Balance due (BDT) |
| --- | --- | ---: |
| Selection | Rafi checks Friday’s schedule and chooses football from 18:00 to 19:30. The full session costs BDT 1,800. | — |
| Hold | The server rechecks availability, calculates the price, and holds the field for 10 minutes while Rafi pays. | 1,800 |
| Confirmation | The server verifies his advance of BDT 500 with SSLCommerz. Staff see a confirmed booking on Friday’s calendar. | 1,300 |
| Arrival | Rafi pays the remaining BDT 1,300 in cash. Staff record the payment against his booking. | 0 |
| After the match | Staff mark the booking `Completed`. Both payments remain in its history. | 0 |

**Phone and walk-in bookings** work even for customers without an account. Staff enter the customer’s name and phone number, and the booking is confirmed at once. The reservation identifies both the customer and the staff member who entered it.

## Availability

Staff set up **slots** once and reuse them each day. A **booking** reserves one of those slots on a particular date for a customer and a sport. Staff can also close the field for maintenance by blocking a period on the calendar.

Sessions can vary in length and overlap on the published schedule. Once a customer reserves the field, every session that overlaps that reservation becomes unavailable, even for a different sport.

| Request for the same Friday | Result while Rafi holds 18:00–19:30 |
| --- | --- |
| Football, 18:00–19:00 | Unavailable. The shorter session falls inside Rafi’s reservation. |
| Cricket, 19:00–20:00 | Unavailable. The first 30 minutes overlap. |
| Football, 19:30–21:00 | Available if otherwise free. One session can start when the previous one ends. |

### Late-night sessions

The calendar uses Bangladesh time (`Asia/Dhaka`) and stores exact booking timestamps in UTC. If the field opens Friday at 18:00 and closes Saturday at 02:00, a session starting Saturday at 00:30 belongs to **Friday’s business day**. It uses Friday’s pricing while retaining its actual Saturday start time.

## Design decision: the database refuses double bookings

Rafi and a staff member could both see 18:00 as available and reserve it seconds apart. Checking for a free slot before saving is not enough, because both checks can pass before either booking is saved.

PostgreSQL therefore has an [exclusion constraint](docs/TURF_BOOKING_SPEC.md#5-constraints-to-add-by-raw-sql) on the booking table. It rejects a pending or confirmed booking whose time range overlaps another one on the same field. The first request succeeds. The other receives HTTP `409 Conflict` and the message “This slot is already booked.”

The rule holds for every way into the system: the website, the counter, a late payment, or a script. The cost is one step outside Prisma. The constraint is written in SQL inside a migration, because Prisma’s schema cannot describe it.

## Pricing

Staff and admins set a flat price per slot in whole Bangladeshi taka (BDT). Admins can set special prices for weekdays, dates, or date ranges, and check what any day will cost before customers see it.

| Example for the 18:00–19:30 slot | Price (BDT) | Why |
| --- | ---: | --- |
| Ordinary day | 1,500 | The slot’s base price applies. |
| Friday | 1,800 | A Friday rule applies to this slot. |
| 14 April 2027 | 2,000 | A Pohela Boishakh rule applies to all slots on this date. |

A date or date-range rule takes precedence over a weekday rule, which takes precedence over an everyday rule. At equal priority, a rule for the selected slot wins over one covering every slot. The server saves the final price and exact times with the booking, so later edits only affect new reservations.

## Bookings and payments

| Booking status | Meaning |
| --- | --- |
| `Pending` | A temporary hold protects the slot while the customer pays. |
| `Confirmed` | The advance has been verified, or staff made the booking. The field is reserved. |
| `Expired` | The hold ended before confirmation. The time is available again if otherwise free. |
| `Cancelled` | The customer or staff cancelled a pending or confirmed booking. |
| `Completed` | The confirmed session has finished. |

Each advance, balance payment, or refund has its own record. Only successful payments count toward the balance.

- **Online payments** go through SSLCommerz. A payment is saved only after the server has asked SSLCommerz whether it is real and for how much. Its transaction ID counts once, even when SSLCommerz reports it several times.
- **Late payments.** If the money arrives after a hold expires, the booking is confirmed when the time is still free. Otherwise it appears in the admin’s list of refunds.
- **Cancelling.** A customer who cancels at least 24 hours before the start gets the payment back, less half of the advance. When the turf cancels, everything goes back.

## Where the sign-in token is kept

The API issues a JWT when someone signs in, and a middleware checks it on every private route. The token is kept in an **`httpOnly` cookie**, and page scripts never see it.

The browser only calls the website at `/api/v1/*`. A [route handler](frontend/src/app/api/v1/%5B...path%5D/route.ts) in Next.js forwards each call to Express. When the answer holds a token, the handler moves it into the cookie and leaves it out of the answer. On later calls it reads the cookie and adds the `Authorization: Bearer` header.

- **Why not `localStorage`?** Any script on the page can read `localStorage`, including one from a compromised package. No script can read an `httpOnly` cookie.
- **Other websites** cannot use the session, because the cookie is `SameSite=Lax`. In production, it only travels over HTTPS.
- **Signing out works at once.** The API stores each session’s ID and checks it on every request. Signing out, resetting the password, or suspending the user ends the session before the token expires.

A reload keeps the user signed in. Opening a private page while signed out leads to the sign-in page and then back to the page they wanted.

## Technology

| Area | What it uses |
| --- | --- |
| [Frontend](frontend/) | Next.js App Router, React, and TypeScript. Redux Toolkit with RTK Query for data, React Hook Form with Zod for forms, Tailwind CSS with shadcn/ui, Recharts, GSAP, and Lenis. |
| [Backend](backend/) | Node.js, Express, and TypeScript, with Zod for validation. The [API router](backend/src/app/routes/api.routes.ts) mounts one module per topic under `/api/v1`. |
| [Database](docs/TURF_BOOKING_SPEC.md#4-prisma-schema) | PostgreSQL with Prisma |
| Services | SSLCommerz for payments, Google Identity Services for sign-in, and Resend for emails |

## Development setup

You need Node.js 24.11 or newer, pnpm, and a PostgreSQL database. The frontend and backend have separate dependencies, so run each block from the repository root in its own terminal.

**Backend**

```sh
cd backend
cp .env.example .env   # then fill it in
pnpm install
pnpm db:migrate        # creates the tables
pnpm seed:admin        # creates the first admin from ADMIN_*
pnpm seed:field        # creates the field from FIELD_*
pnpm dev
```

The API listens on port `5000`. Fill in `DATABASE_URL`, `JWT_SECRET`, `ADMIN_*`, and `FIELD_*`. The other variables can wait. Until they are set, online payment is off, the Google button is hidden, and no emails are sent. [The example file](backend/.env.example) explains each one.

**Frontend**

```sh
cd frontend
cp .env.example .env.local
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) and sign in as the admin. Add sports, then create slots under **Slots**. The booking page shows them right away.

**Checks**

```sh
cd backend && pnpm lint && pnpm test && pnpm build
cd frontend && pnpm lint && pnpm build
```

## Deployment

Deploy the two folders as separate projects. Keep the backend in the same region as the database, because one request can need several queries.

| Project | Build and start | Variables that change |
| --- | --- | --- |
| `backend` | `pnpm build`, then `pnpm start` | `NODE_ENV=production`, `FRONTEND_URL`, `BACKEND_URL`, and `TRUST_PROXY_HOPS=2` when the host also has a proxy |
| `frontend` | `pnpm build`, then `pnpm start`, or Vercel | `API_URL` with the address of the backend, `NEXT_PUBLIC_GOOGLE_CLIENT_ID`, `NEXT_PUBLIC_TURF_ADDRESS`, and `NEXT_PUBLIC_TURF_PHONE` |

The build puts the `NEXT_PUBLIC_` values into the pages, so set them first and build again after a change. The website hides the Google button, the address, and the phone number while they are blank.

## Further reading

- [Turf Booking System Spec](docs/TURF_BOOKING_SPEC.md) covers the product decisions, database schema, booking rules, and required test cases.
- [Project Guide](docs/PROJECT_GUIDE.md) explains how to implement these rules in the frontend and API.
- [Frontend design](docs/FRONTEND_DESIGN.md) explains the pages, the look, and the payment rules.
- [Authentication API](backend/src/app/modules/auth/README.md) documents account registration, Google sign-in, and protected requests.
