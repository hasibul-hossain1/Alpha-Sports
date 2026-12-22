# Alpha Sports

![Indoor turf beneath a steel roof, with spray-painted portraits of Cristiano Ronaldo and Lionel Messi on the walls](docs/alpha-sports.png)

Alpha Sports is a booking system for a single indoor turf in Bangladesh. Online, phone, and walk-in reservations share one calendar. When staff take a booking over the phone, players checking the schedule online can see that the field is taken.

Players can pay an advance online and settle the rest in cash when they arrive. Staff can see the agreed price, payments received, and balance due on the same reservation.

[Booking example](#a-friday-evening-booking) · [Roles](#roles) · [Availability](#availability) · [Pricing](#pricing) · [Payments](#bookings-and-payments) · [Setup](#development-setup)

> **In development** — The current code includes a Next.js starter page and an Express health endpoint. The booking and payment workflows below describe the planned application.

<details>
<summary>বাংলায় সংক্ষেপে</summary>

আলফা স্পোর্টস একটি ইনডোর টার্ফের মাঠ বুকিং ও ভাড়ার হিসাব রাখার জন্য তৈরি হচ্ছে। খেলোয়াড় তারিখ বেছে নিলে ওই দিন কখন মাঠ খালি আছে আর কোন স্লটের ভাড়া কত, তা দেখতে পারবেন। ফোনে বা কাউন্টারে কেউ বুকিং করলে স্টাফ সেটি একই ক্যালেন্ডারে যোগ করবেন।

ধরা যাক, শুক্রবার সন্ধ্যা ৬টা থেকে সাড়ে ৭টা পর্যন্ত ফুটবল খেলার জন্য মাঠ বুক করেছেন রাফি। একই দিনে ৭টা থেকে ক্রিকেট খেলতে চাইলে প্রথম আধা ঘণ্টা রাফির বুকিংয়ের সঙ্গে মিলে যাবে। তাই ক্রিকেটের সময় নিতে হবে সাড়ে ৭টা বা তার পরে। রাফির স্লটের ভাড়া ১,৮০০ টাকা হলে অনলাইনে ৫০০ টাকা অগ্রিম দেওয়ার পর কাউন্টারে বাকি দেখাবে ১,৩০০ টাকা।

</details>

## A Friday evening booking

Rafi wants to play football on Friday evening. He finds a 90-minute slot and decides to pay the advance online.

| Stage | What happens | Balance due |
| --- | --- | ---: |
| Selection | Rafi checks Friday’s schedule and chooses football from 18:00 to 19:30. The full session costs ৳1,800. | — |
| Hold | The server rechecks availability, calculates the price, and holds the field while Rafi pays. | ৳1,800 |
| Confirmation | The server verifies his ৳500 advance with the payment provider. Staff see a confirmed booking on Friday’s calendar. | ৳1,300 |
| Arrival | Rafi pays the remaining ৳1,300 in cash. Staff record the payment against his booking. | ৳0 |
| After the match | The booking moves to `Completed`. Both payments remain in its history. | ৳0 |

The times and amounts are examples. The proposed hold lasts 10 minutes. If it expires before confirmation, another player can book the field.

**Phone and walk-in bookings** work even for customers without an account. Staff enter the customer’s name and phone number. The reservation identifies both the customer and the staff member who entered it. Under the proposed policy, staff can confirm these bookings immediately.

## Roles

Everyone who signs up starts as a player. Only an admin can change roles.

| Role | What they can do | What they need to see |
| --- | --- | --- |
| Player | Choose a date, slot, and sport, pay an advance, and manage their own bookings. | Upcoming games, booking history, payment status, and outstanding balances. |
| Staff | Take phone and walk-in bookings, record cash, manage slots and sports, and block time for closures. | The daily schedule, customer details, and amounts to collect. |
| Admin | Handle staff tasks, set opening hours and special prices, manage accounts, and issue refunds. | All bookings and payments, plus revenue reports. |

## Availability

Staff set up **slots** once and reuse them each day. A **booking** reserves one of those slots on a particular date for a customer and a sport. Two consecutive slots count as two bookings. Staff can also close the field for maintenance by blocking a period on the calendar.

Sessions can vary in length and overlap on the published schedule. Once a customer reserves the field, every session that overlaps that reservation becomes unavailable, even for a different sport.

| Request for the same Friday | Result while Rafi holds 18:00–19:30 |
| --- | --- |
| Football, 18:00–19:00 | Unavailable. The shorter session falls inside Rafi’s reservation. |
| Cricket, 19:00–20:00 | Unavailable. The first 30 minutes overlap. |
| Football, 19:30–21:00 | Available if otherwise free. One session can start when the previous one ends. |

### Preventing double bookings

Rafi and a staff member could both see 18:00 as available and reserve it seconds apart. To handle that race, PostgreSQL checks for overlapping reservations when it saves each booking. The first request succeeds and the other receives HTTP `409 Conflict`. Bookings and maintenance closures also lock the same field record so the server processes them in order.

### Late-night sessions

The calendar uses Bangladesh time (`Asia/Dhaka`) and stores exact booking timestamps in UTC. If the field opens Friday at 18:00 and closes Saturday at 02:00, a session starting Saturday at 00:30 belongs to **Friday’s business day**. It uses Friday’s pricing while retaining its actual Saturday start time.

## Pricing

Staff and admins set a flat price per slot in whole Bangladeshi taka (BDT). A 60-minute slot and a 90-minute slot can each have their own price. Admins can set special prices for weekdays, dates, or date ranges.

| Example for the 18:00–19:30 slot | Price | Why |
| --- | ---: | --- |
| Ordinary day | ৳1,500 | The slot’s base price applies. |
| Friday | ৳1,800 | A Friday rule applies to this slot. |
| 14 April 2027 | ৳2,000 | A Pohela Boishakh rule applies to all slots on this date. |

A date or date-range rule takes precedence over a weekday rule, which takes precedence over an everyday rule. At equal priority, a rule for the selected slot wins over one covering every slot. The server saves the final price and exact times with the booking so later edits only affect new reservations.

## Bookings and payments

**Confirmed** means the field is reserved. Rafi’s booking is confirmed after his advance clears, even though he still owes ৳1,300.

| Booking status | Meaning |
| --- | --- |
| `Pending` | A temporary hold protects the slot while the customer pays. |
| `Confirmed` | The required advance has been verified or staff have confirmed the reservation. |
| `Expired` | The hold ended before confirmation. The time is available again if otherwise free. |
| `Cancelled` | The customer or staff cancelled a pending or confirmed booking. |
| `Completed` | The confirmed session has finished. |

Each advance, balance payment, or refund has its own record. Only successful payments count toward the balance. Staff record who received cash. For online payments, the server verifies the transaction with the provider and uses its unique ID to count repeated notifications only once.

If payment arrives after a hold expires, the server checks availability again. It can confirm the booking if the time is still free. If someone else has booked it, the payment is flagged for a refund.

The venue’s opening hours, rates, booking window, required advance, and cancellation and refund policies are still [open decisions](docs/TURF_BOOKING_SPEC.md#11-open-questions).

## Code and technology

| Area | Current code or planned design |
| --- | --- |
| [Frontend](frontend/) | Next.js App Router, React, TypeScript, and Tailwind CSS. Start with the [home page](frontend/src/app/page.tsx). |
| [Backend](backend/) | Node.js, Express, and TypeScript, with Zod available for validation. The [API router](backend/src/app/routes/api.routes.ts) mounts routes under `/api/v1`. |
| [Planned database](docs/TURF_BOOKING_SPEC.md#4-prisma-schema) | PostgreSQL and Prisma will store users, sports, the field, slots, pricing rules, bookings, payments, and closures. |

## Development setup

The frontend and backend have separate dependencies and lockfiles. Use Node.js and the pnpm version declared in each package’s `package.json`. Run the following blocks in separate terminals from the repository root on a development machine.

**Frontend**

```sh
cd frontend
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) to see the starter page.

**Backend**

```sh
cd backend
pnpm install
pnpm build
pnpm start
```

The backend defaults to port `5000`. Set `PORT` to override it. From another terminal, request the [health endpoint](backend/src/app/modules/health/health.routes.ts) on the default port.

```sh
curl http://localhost:5000/api/v1/health
```

The expected response is `{"status":"ok"}`. This endpoint checks that the API can respond without a database connection.

## Further reading

- [Turf Booking System Spec](docs/TURF_BOOKING_SPEC.md) covers the product decisions, database schema, booking rules, and required test cases.
- [Project Guide](docs/PROJECT_GUIDE.md) explains how to implement these rules in the frontend and API.
