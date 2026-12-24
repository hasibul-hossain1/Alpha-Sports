# Alpha Sports frontend: implementation plan

> **For agentic workers:** work through this plan task by task with superpowers:executing-plans. Push to `main` at the end of each phase.

**Goal:** build the website and the role dashboards on top of the existing API.

**Architecture:** Next.js pages render a static shell, and client components load data with RTK Query. The browser only calls the website's own `/api/v1/*`, which forwards to Express with the token from an `httpOnly` cookie.

**Spec:** [FRONTEND_DESIGN.md](FRONTEND_DESIGN.md) and [TURF_BOOKING_SPEC.md](TURF_BOOKING_SPEC.md)

## Global constraints

- Next.js 16.5 with `cacheComponents`: anything that reads the URL or the current time sits inside `<Suspense>` or renders after data arrives.
- Next.js keeps up to three hidden pages mounted. Close dialogs and reset forms after a successful submit.
- Money is whole taka. Dates are `YYYY-MM-DD` business dates in `Asia/Dhaka`. Never use the browser's own timezone.
- Every list and form has a loading, an empty, and an error state, and buttons are disabled while a request runs.
- API messages are shown to the user as they are.

## Review focus

1. Two people take the same slot: the second sees "already booked", and the list refreshes.
2. The 10-minute hold ends while the payment form is open: the form closes and says why.
3. A session ends in the middle of work: the user goes to sign-in and comes back to the same page.
4. A slot that crosses midnight shows under the right business date.
5. The gateway's return page is opened twice: one payment is saved.

## Folder structure

```
frontend/src/
  app/(site)/          home, book, sign-in and other public pages
  app/dashboard/       every signed-in page
  app/api/v1/[...path] forwards calls to Express and manages the session cookie
  proxy.ts             sends signed-out visitors of /dashboard to /sign-in
  store/               Redux store, base API, booking draft slice
  features/<name>/     API endpoints, types, zod schemas, and components of one feature
  components/          ui (shadcn) and shared pieces
  lib/                 dates, money, class names
```

---

## Phase 1: foundation

### Task 1: API lists, details, and session length

**Files:** `backend/src/app/modules/{booking,payment,pricingRule,auth}`, `backend/src/app/app.ts`

**Produces**

```ts
// GET /bookings/my, GET /bookings/manage
type BookingPage = { bookings: ListedBooking[]; page: number; pageSize: number; total: number };
type ListedBooking = Booking & { sport: { name: string } | null; balance: Balance };
// GET /bookings/:bookingId
type BookingDetails = ListedBooking & { slot: { name: string | null } | null; createdBy: { name: string } | null };
// GET /payments
type PaymentPage = { payments: ListedPayment[]; page: number; pageSize: number; total: number };
```

- [x] `sort` accepts `startAt`, `createdAt`, `totalAmount`, each with an optional `-` for descending. Default `-startAt`.
- [x] `status=Expired` includes pending bookings whose hold has passed. `status=Pending` excludes them.
- [x] Check against the running API: search, every filter, both sort directions, page 2, another player's booking returns 404, a player on `/payments` returns 403.

### Task 2: SSLCommerz

**Files:** create `payment/gateway.ts` (requests and response checks), `payment/gateway.test.ts`; modify the payment routes, controller, and service.

**Produces**

```ts
startGatewayPayment(input: { bookingId: string; amount: number }, user: AuthUser): Promise<{ url: string }>
recordGatewayPayment(validationId: string): Promise<Payment>
getPaymentHold(booking: { createdAt: Date; expiresAt: Date }, now: Date): Date   // now + 10 min, at most createdAt + 30 min, never earlier than expiresAt
```

- [x] Unit tests: an invalid status, a wrong currency, and a missing booking reference are rejected. A risky payment asks for review. The hold is capped.
- [x] Sandbox test: pay, return, reload the return page, and find one `Paid` payment and a confirmed booking.

### Task 3: website base

- [x] shadcn, fonts, colours, Redux store, `baseApi` with the API's error format, toasts.
- [x] `app/api/v1/[...path]/route.ts` forwards method, query, and JSON body, and adds the token. It moves `accessToken` from sign-in responses into the cookie and clears the cookie on sign-out or 401.
- [x] `proxy.ts` redirects `/dashboard/*` without a cookie to `/sign-in?next=<page>`. `next` only accepts paths on this site.

### Task 4: accounts

- [x] Sign in, sign up (then signed in automatically), Google with the mobile number step, forgot, reset, and verify.
- [x] Check: wrong password, taken email, short password, redirect back to the intended page, reload while signed in.

## Phase 2: booking and the player dashboard

### Task 5: Book and slot details

- [x] `/book`: today plus 7 days, slots with time, price, and state. `/book/[slotId]?date=`: details, sport, rules, and the button that holds the slot.
- [x] Signed-out players sign in and return to the same slot. Staff are pointed to New booking.

### Task 6: dashboard layout, my bookings, payment

- [x] `features/navigation.ts` lists the menu with roles. The sidebar collapses to icons, and becomes a drawer below 1024 px.
- [x] Booking details: status, hold countdown, SSLCommerz, payment history, cancel up to 24 hours before.

## Phase 3: staff and admin

### Task 7: daily work

- [x] Today: sessions, taka to collect, payments to check, and the day's schedule.
- [x] All bookings: search, status, dates, sort, and pages in the URL. New booking for a phone customer on any date.
- [x] Confirm, complete, cancel, record cash, and verify or reject a risky payment.

### Task 8: setup

- [x] Slots (create, generate, edit with a warning about upcoming bookings, switch off), sports (full CRUD), closed times (with the list of affected bookings).

### Task 9: admin

- [x] Users, special prices with a preview, all payments, refunds, reports with charts, field settings.

## Phase 4: home page and final checks

### Task 10: home

- [x] Floodlight opening, painted headline, today's slots, rolling ball, venue facts, rules, footer. Reduced motion shows the finished state.

### Task 11: a longer home page to play with

One folder in `features/home/` for each part. Rules and positions are plain functions (`rules.ts`, `places.ts`, `sky.ts`), and drawing and physics have files of their own.

- [x] `field/`: the field is put together in 3D while the visitor scrolls.
- [x] `penalty/`: five shots, and a keeper who learns.
- [x] `day/`: a ball to pull through the day's real slots, under a sky that follows the time.
- [x] `teams/`: names on a board, mixed into two teams, moved by hand or with the arrow keys.
- [x] `wall/`: a wall to spray, with a can that shows how.
- [x] `grass/`: grass that parts for the mouse, and a ball to kick.
- [x] Each part at 360, 390, 768, 1440, and 1920 px, with the keyboard, and with reduced motion.

### Task 12: checks

- [x] Type check, lint, build, and every page at 390, 768, and 1440 px for each role.
- [x] Keyboard use, focus, contrast, and the Review focus list.
- [x] README: features, setup, environment variables, where the token is stored and why.
