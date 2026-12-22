# Alpha Sports

Alpha Sports is a turf booking system for a single field in Bangladesh. Players will be able to choose a date, select an available time slot and a sport, and reserve the field. Staff and admins will manage sports, slots, and prices. Slot lengths can vary, prices are set per slot in BDT, and the booking calendar uses the `Asia/Dhaka` time zone.

## Project status

The frontend is a Next.js starter and the backend exposes a health endpoint. Booking, slot management, payments, and role-based access are planned. The specification defines three roles.

| Role | Planned capabilities |
| --- | --- |
| Player | Browse available slots, book the field, and manage personal bookings. |
| Staff | Manage slots and sports, book for walk-in or phone customers, and record cash payments. |
| Admin | Manage field settings and user roles, set special-day prices, and review revenue. |

## Repository layout

| Directory | Purpose |
| --- | --- |
| [frontend/](frontend/) | Web app built with Next.js, React, TypeScript, and Tailwind CSS. |
| [backend/](backend/) | Node.js API built with Express and TypeScript. Zod is available for validation. |
| [docs/](docs/) | Project requirements and technical design. PostgreSQL and Prisma are planned for persistence. |

## Development setup

Use Node.js and the pnpm version declared in each package's `package.json`. Run each block from the repository root in its own terminal on an environment authorized for development runs.

**Frontend**

```sh
cd frontend
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

**Backend**

```sh
cd backend
pnpm install
pnpm build
pnpm start
```

The backend defaults to port `5000`. Set the `PORT` environment variable to override it. The source defines `GET /api/v1/health` to return `{"status":"ok"}`.

```sh
curl http://localhost:5000/api/v1/health
```

## Specification

See the [Turf Booking System Spec](docs/TURF_BOOKING_SPEC.md) for booking rules, the data model, pricing, and payment flows. Use it as the source of truth for product scope.
