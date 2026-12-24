# Alpha Sports: Turf Booking System Spec

Context for an AI coding agent. Read the whole file before writing code.

**How to read it**

- **Decided**: confirmed by the owner. Do not change without asking.
- **Default**: a recommendation the owner has not explicitly confirmed. Follow it, but keep it easy to change.
- **Open**: not decided (section 11). Ask the owner before building anything that depends on it.

Schema diagram: https://drawsql.app/teams/salaf-tech/diagrams/alpha-sports

---

## 1. Overview

**Decided**

- Booking system for **one turf business with one field**. It is not a SaaS or marketplace. Do not add tenants, turf owners, approval flows, commissions or payouts.
- Admin or staff create time slots and set each slot's price. Customers pick a date, a slot and a sport.
- Pricing is **per slot, not per hour**. Never prorate.
- Slots are dynamic: any start time, length and price, editable at any time.
- Sports are dynamic: admin or staff create them, customers only select.
- Database: PostgreSQL. ORM: Prisma.
- Location: Bangladesh. Currency: BDT, stored as whole-taka integers. Business timezone: `Asia/Dhaka`.

**Out of scope for now:** reviews, coupons and discounts, teams, tournaments, notifications, multiple fields.

---

## 2. Roles

**Decided:** one `role` enum on `User`: `Player`, `Staff`, `Admin`. Default is `Player`.

Permissions (**Default**, except slot and sport management, which is Decided):

| Action | Player | Staff | Admin |
|---|---|---|---|
| View available slots, create own booking | Yes | Yes | Yes |
| View and cancel own bookings | Yes | Yes | Yes |
| Create a booking for a phone or walk-in customer | No | Yes | Yes |
| View all bookings, record cash payment | No | Yes | Yes |
| Create, edit, deactivate slots, including price | No | Yes | Yes |
| Create, edit, deactivate, delete sports | No | Yes | Yes |
| Block time (`BlockedSlot`) | No | Yes | Yes |
| Manage special-day pricing (`PricingRule`) | No | No | Yes |
| Issue refunds, view full revenue reports | No | No | Yes |
| Edit field settings, manage users and roles | No | No | Yes |

**Security:** public signup must never accept `role` from the request. Always create `Player`. Only an Admin can change roles.

**Authentication (Decided):** support email/password and Google sign-in. Require a mobile number when creating an account. Google opens the account that already has the same Gmail or Google Workspace address, and the password of that account keeps working. With any other address, link Google only after the user signs in to that account. The API uses JWT bearer tokens and keeps a revocable session record for each token. Verification and password reset emails are sent with Resend. Default: users can sign in and book before verifying their email.

---

## 3. Tables

| Table | Purpose |
|---|---|
| `User` | Players, staff and admins |
| `AuthSession` | Revocable sessions associated with signed access tokens |
| `Sport` | Sports a customer can select |
| `Field` | The field. **Exactly one row**, created by a seed script |
| `Slot` | Reusable daily time slot with its price |
| `PricingRule` | Price override for special dates or weekdays |
| `Booking` | One customer taking one slot on one date |
| `Payment` | Money received or refunded for a booking |
| `BlockedSlot` | Time when the field is closed |

### Concepts that are easy to confuse

- **`Slot` is a template, not a daily record.** One row such as 18:00-19:30 applies every day. Do not generate a row per date.
- **`Slot.startTime/endTime`** are times of day with no date. **`Booking.startAt/endAt`** are exact timestamps for one booking.
- **`Booking` vs `BlockedSlot`**: both make time unavailable. A booking has a customer, a price and payments. A blocked slot is closed by the business (maintenance, event) and has only a `reason`.
- **`Booking.userId` vs `createdById`**: `userId` is whose booking it is, and is null for a customer without an account. `createdById` is who entered it.
- **`Booking.totalAmount` vs `Payment`**: what is owed vs what has been received.
- **`Field.openTime/closeTime`** are the daily opening hours. They only limit which slots may be created.

### Why `Field` exists with one row

It holds the opening hours, and a second field could be added later without migrating bookings. The UI must not ask the customer to choose a field. The backend fills in `fieldId`. No "Add field" screen is needed.

---

## 4. Prisma schema

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

enum UserRole {
  Player
  Staff
  Admin
}

enum UserStatus {
  Active
  Suspended
}

enum BookingStatus {
  Pending
  Confirmed
  Completed
  Cancelled
  Expired
}

enum PaymentMethod {
  OnlinePayment
  Cash
}

enum PaymentType {
  Advance
  Due
  Refund
}

enum PaymentStatus {
  Pending
  Paid
  Failed
}

model User {
  id              String     @id @default(uuid()) @db.Uuid
  name            String     @db.VarChar(255)
  email           String     @unique @db.VarChar(255)
  mobileNumber    String     @unique @db.VarChar(255)
  role            UserRole   @default(Player)
  passwordHash    String?    @db.VarChar(255)
  googleSubject   String?    @unique @db.VarChar(255)
  avatarUrl       String?    @db.VarChar(255)
  status          UserStatus @default(Active)
  emailVerifiedAt DateTime?  @db.Timestamptz
  createdAt       DateTime   @default(now()) @db.Timestamptz
  updatedAt       DateTime   @default(now()) @updatedAt @db.Timestamptz
  deletedAt       DateTime?  @db.Timestamptz

  bookings         Booking[] @relation("BookingCustomer")
  createdBookings  Booking[] @relation("BookingCreator")
  receivedPayments Payment[]
  createdSports    Sport[]
  createdSlots     Slot[]
  authSessions     AuthSession[]
}

model AuthSession {
  id        String   @id @default(uuid()) @db.Uuid
  userId    String   @db.Uuid
  expiresAt DateTime @db.Timestamptz
  createdAt DateTime @default(now()) @db.Timestamptz

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId, expiresAt])
}

model Sport {
  id          String   @id @default(uuid()) @db.Uuid
  name        String   @unique @db.VarChar(255)
  iconUrl     String?  @db.VarChar(255)
  sortOrder   Int      @default(0)
  isActive    Boolean  @default(true)
  createdById String?  @db.Uuid
  createdAt   DateTime @default(now()) @db.Timestamptz
  updatedAt   DateTime @default(now()) @updatedAt @db.Timestamptz
  deletedAt   DateTime? @db.Timestamptz // null = not deleted

  createdBy User?     @relation(fields: [createdById], references: [id], onDelete: SetNull)
  bookings  Booking[]
}

model Field {
  id        String   @id @default(uuid()) @db.Uuid
  name      String   @db.VarChar(255)
  size      String?  @db.VarChar(255)
  openTime  DateTime @db.Time(0)
  closeTime DateTime @db.Time(0)
  isActive  Boolean  @default(true)
  createdAt DateTime @default(now()) @db.Timestamptz
  updatedAt DateTime @default(now()) @updatedAt @db.Timestamptz

  slots        Slot[]
  bookings     Booking[]
  blockedSlots BlockedSlot[]
}

model Slot {
  id          String   @id @default(uuid()) @db.Uuid
  fieldId     String   @db.Uuid
  name        String?  @db.VarChar(255)
  startTime   DateTime @db.Time(0)
  endTime     DateTime @db.Time(0)
  price       Int
  isActive    Boolean  @default(true)
  createdById String?  @db.Uuid
  createdAt   DateTime @default(now()) @db.Timestamptz
  updatedAt   DateTime @default(now()) @updatedAt @db.Timestamptz

  field        Field         @relation(fields: [fieldId], references: [id], onDelete: Restrict)
  createdBy    User?         @relation(fields: [createdById], references: [id], onDelete: SetNull)
  pricingRules PricingRule[]
  bookings     Booking[]

  @@index([fieldId, isActive])
}

model PricingRule {
  id         String    @id @default(uuid()) @db.Uuid
  slotId     String?   @db.Uuid // null = applies to every slot
  name       String    @db.VarChar(255)
  startDate  DateTime? @db.Date
  endDate    DateTime? @db.Date
  daysOfWeek Int[] // 0 = Sunday ... 6 = Saturday. Empty = every day
  price      Int
  priority   Int       @default(0)
  isActive   Boolean   @default(true)
  createdAt  DateTime  @default(now()) @db.Timestamptz
  updatedAt  DateTime  @default(now()) @updatedAt @db.Timestamptz

  // Must be Restrict. SetNull would turn a one-slot rule into an all-slots rule.
  slot Slot? @relation(fields: [slotId], references: [id], onDelete: Restrict)

  @@index([slotId])
}

model Booking {
  id            String        @id @default(uuid()) @db.Uuid
  fieldId       String        @db.Uuid
  slotId        String        @db.Uuid
  sportId       String        @db.Uuid
  userId        String?       @db.Uuid
  createdById   String?       @db.Uuid
  customerName  String        @db.VarChar(255)
  customerPhone String        @db.VarChar(255)
  startAt       DateTime      @db.Timestamptz
  endAt         DateTime      @db.Timestamptz
  totalAmount   Int
  cancellationFee Int? // what the business keeps after a cancellation
  status        BookingStatus @default(Pending)
  expiresAt     DateTime?     @db.Timestamptz
  createdAt     DateTime      @default(now()) @db.Timestamptz
  updatedAt     DateTime      @default(now()) @updatedAt @db.Timestamptz

  field     Field     @relation(fields: [fieldId], references: [id], onDelete: Restrict)
  slot      Slot      @relation(fields: [slotId], references: [id], onDelete: Restrict)
  sport     Sport     @relation(fields: [sportId], references: [id], onDelete: Restrict)
  user      User?     @relation("BookingCustomer", fields: [userId], references: [id], onDelete: SetNull)
  createdBy User?     @relation("BookingCreator", fields: [createdById], references: [id], onDelete: SetNull)
  payments  Payment[]

  @@index([fieldId, startAt])
  @@index([userId])
  @@index([slotId])
  @@index([status, expiresAt])
}

model Payment {
  id              String        @id @default(uuid()) @db.Uuid
  bookingId       String        @db.Uuid
  receivedById    String?       @db.Uuid
  amount          Int
  method          PaymentMethod
  paymentProvider String?       @db.VarChar(255) // SSLCommerz. Null for cash
  type            PaymentType
  transactionId   String?       @unique @db.VarChar(255)
  status          PaymentStatus @default(Pending)
  createdAt       DateTime      @default(now()) @db.Timestamptz
  updatedAt       DateTime      @default(now()) @updatedAt @db.Timestamptz

  booking    Booking @relation(fields: [bookingId], references: [id], onDelete: Restrict)
  receivedBy User?   @relation(fields: [receivedById], references: [id], onDelete: SetNull)

  @@index([bookingId])
}

model BlockedSlot {
  id        String   @id @default(uuid()) @db.Uuid
  fieldId   String   @db.Uuid
  startAt   DateTime @db.Timestamptz
  endAt     DateTime @db.Timestamptz
  reason    String?  @db.VarChar(255)
  createdAt DateTime @default(now()) @db.Timestamptz

  field Field @relation(fields: [fieldId], references: [id], onDelete: Restrict)

  @@index([fieldId, startAt])
}
```

Notes:

- `daysOfWeek` is nullable in the diagram. Prisma does not support nullable lists, so an **empty array means every day**.
- Prisma 8 returns `Time` columns as strings such as `"18:30:00"`. Treat them as Dhaka wall-clock times and do not timezone-convert them. The slot API reads and writes `HH:MM`.
- The project uses Prisma 8. The block above is a reference in Prisma 6 syntax. The working schema is `backend/src/prisma/contract.prisma`, and it wins if the two differ.
- Enums are plain `enum` blocks, stored as `text` with a `CHECK` constraint rather than as native PostgreSQL enum types. In backend code, import them from `backend/src/prisma/enums.ts`, for example `UserRole.Staff`.
- After a schema change, run these in `backend/`: `pnpm run contract:emit`, `pnpm run migration:plan`, review the new migration, then `pnpm run db:migrate`.

---

## 5. Constraints to add by raw SQL

These are already in the database. The `CHECK` constraints are declared in `contract.prisma`. Prisma cannot express `booking_no_overlap`, so it exists only in the migrations. A migration that changes a column it uses, such as `Booking.status`, must drop it and add it back. The SQL for reference:

```sql
CREATE EXTENSION IF NOT EXISTS btree_gist;

-- Prevents double booking even when two requests arrive at the same moment
ALTER TABLE "Booking" ADD CONSTRAINT booking_no_overlap
EXCLUDE USING gist (
  "fieldId" WITH =,
  tstzrange("startAt", "endAt") WITH &&
) WHERE (status IN ('Pending', 'Confirmed'));

ALTER TABLE "Booking" ADD CONSTRAINT booking_time_valid CHECK ("endAt" > "startAt");
ALTER TABLE "Booking" ADD CONSTRAINT booking_amount_valid CHECK ("totalAmount" >= 0);
ALTER TABLE "Booking" ADD CONSTRAINT booking_cancellation_fee_valid CHECK ("cancellationFee" >= 0);
ALTER TABLE "BlockedSlot" ADD CONSTRAINT blocked_time_valid CHECK ("endAt" > "startAt");
ALTER TABLE "Slot" ADD CONSTRAINT slot_price_valid CHECK (price >= 0);
ALTER TABLE "PricingRule" ADD CONSTRAINT rule_price_valid CHECK (price >= 0);
ALTER TABLE "Payment" ADD CONSTRAINT payment_amount_valid CHECK (amount > 0);
```

`booking_no_overlap` is **mandatory**. An application-level check alone allows double booking under concurrency. Back-to-back bookings (19:30 end, 19:30 start) are allowed.

---

## 6. Time rules

1. Store timestamps in UTC. Do all day, weekday and slot-time logic in `Asia/Dhaka`.
2. **Crossing midnight:** if `endTime <= startTime`, the end is on the next day. This applies to both `Slot` and `Field` hours. `closeTime` of 00:00 means midnight at the end of the day.
3. **Business date:** if the field closes after midnight (for example 18:00-02:00), a slot starting at 00:30 belongs to the previous business date. Its real timestamp is the next calendar day, but weekday and special-date pricing use the business date.

Example: business date 2026-12-25, slot 18:00-19:30 gives `startAt = 2026-12-25T12:00:00Z` and `endAt = 2026-12-25T13:30:00Z`.

---

## 7. Pricing

The price of a slot on a business date:

1. Take rules where `isActive` is true, `slotId` is null or equals the slot, the date is within `startDate`-`endDate` (a null bound is open-ended), and `daysOfWeek` is empty or contains the weekday.
2. The highest `priority` wins. On a tie, a rule for the specific slot beats a rule for all slots.
3. If no rule matches, use `Slot.price`.

Priority is set by the backend. Never ask staff or admin to type it:

| Rule type | Priority |
|---|---|
| Every day | 0 |
| Specific weekdays | 10 |
| Specific date or date range | 20 |

When saving a rule, reject it if another active rule has the same priority, the same `slotId` and an overlapping date and weekday range. Name the conflicting rule in the error.

Example with slot "Evening", price 1500:

| Rule | Match | Price | Priority |
|---|---|---|---|
| Friday evening | Evening slot, `[5]` | 1800 | 10 |
| Pohela Boishakh | all slots, 2027-04-14 | 2000 | 20 |

Normal day 1500, Friday 1800, 14 April 2027 2000.

Always calculate the price on the server and save it in `Booking.totalAmount`. Later slot or rule changes must never alter existing bookings.

---

## 8. Booking flow

### Listing slots for a date

For every active slot, compute `startAt`, `endAt` and price. Mark it unavailable if it is in the past or overlaps a `Confirmed` booking, an unexpired `Pending` booking, or a `BlockedSlot`.

Overlap test: `a.startAt < b.endAt AND a.endAt > b.startAt`

Slots may overlap each other, for example 18:00-19:00 and 18:00-19:30. Booking one makes the other unavailable.

### Creating a booking

Client sends: business date, `slotId`, `sportId`, and customer name and phone when needed. **Ignore any price, end time, `fieldId` or status sent by the client.**

In one database transaction:

1. Lock the `Field` row with `SELECT ... FOR NO KEY UPDATE` (`forNoKeyUpdate()` in Prisma 8). Creating a `BlockedSlot` must take the same lock, because the exclusion constraint does not cover blocked time.
2. Check that the slot and sport exist and are active, the sport is not deleted (`deletedAt` is null), and the start is in the future.
3. Set overlapping `Pending` bookings whose `expiresAt` has passed to `Expired`. Otherwise the constraint still counts them.
4. Reject if a `BlockedSlot` overlaps.
5. Calculate the price.
6. Insert the booking as `Pending` with `expiresAt` (Default: 10 minutes).
7. If `booking_no_overlap` is violated (Postgres error `23P01`), return HTTP 409 "slot already booked".

**Booking window (Decided):** customers can book from today up to 7 days ahead, counted in Dhaka dates. Staff and admin have no limit.

One booking is one slot. A customer taking two slots gets two booking rows.

Staff booking for a phone customer: `userId` is null, `createdById` is the staff member, and name and phone are required. Default: it is confirmed immediately with `expiresAt` null.

### Status transitions

| From | To | When |
|---|---|---|
| `Pending` | `Confirmed` | Required advance is paid, or staff confirms |
| `Pending` | `Expired` | `expiresAt` passed without payment |
| `Pending`, `Confirmed` | `Cancelled` | Cancelled by customer or staff |
| `Confirmed` | `Completed` | The game has finished |

**Cancellation (Decided):** a customer can cancel their own booking until 24 hours before it starts. Staff and admin can cancel at any time.

Reject all other transitions. Run a job every minute to expire old `Pending` bookings.

---

## 9. Payments

- A booking can have several payments, for example a 500 advance online and 1000 due in cash.
- `amount` is always positive. `type` gives the direction.
- `Due left = totalAmount - sum(Paid Advance and Due) + sum(Paid Refund)`
- **Methods (Decided):** SSLCommerz for online payments, and cash. Customers can pay with bKash, Nagad, or a card on the SSLCommerz page.
- Cash: `method = Cash`, `paymentProvider` null, `receivedById` required. Staff record it.
- Online: `method = OnlinePayment`, `paymentProvider = SSLCommerz`. The server asks SSLCommerz to validate every payment, and saves the amount that SSLCommerz reports. A result in the customer's browser is never trusted.
- A transaction is saved once, even when the customer's browser and the SSLCommerz notice (IPN) both report it.
- When SSLCommerz does not answer, the server keeps the payment's reference and asks again every minute for a day.
- **Advance (Decided):** 500 taka, or the full price when it is lower. Payments that reach the advance confirm the booking.
- Starting an online payment holds the slot for another 10 minutes, at most 30 minutes after the booking was made.
- If the money arrives after the hold ended, the booking gets its time back when it is still free. Otherwise the booking stays `Expired` and the money is refundable.
- SSLCommerz can mark a payment as risky. That payment stays `Pending`, and `expiresAt` is null so the booking keeps its slot, until staff verify or reject it. After a rejection the customer gets another 10 minutes.
- **Cancellation (Decided):** `Booking.cancellationFee` is what the business keeps. It is 0 when the turf cancels and half the advance when the customer cancels in time. Default: it is the whole advance when staff cancel for a customer less than 24 hours before the start. It is never more than the customer has paid.
- `Refundable = sum(Paid Advance and Due) - sum(Paid Refund) - cancellationFee` for a cancelled or expired booking. For other bookings, `totalAmount` takes the place of the fee, because an online payment can arrive after staff took the same money in cash. Only an Admin records refunds. An online refund is made in the SSLCommerz merchant panel first, and its reference is saved here.

---

## 10. Admin rules

- **Do not hard-delete** slots or sports, since old bookings reference them.
  - **Slots:** set `isActive = false`.
  - **Sports (Decided):** set `isActive = false` to hide a sport from customers for a while. Deleting a sport sets `deletedAt`, which also hides it from the management list. Adding a sport with the same name as a deleted one restores the old row with the new details, so its bookings stay linked.
- **Editing a slot** affects only new bookings. Warn staff when the slot has upcoming bookings.
- A slot must fit inside `Field.openTime`-`closeTime`. Validate this on create and edit.
- **Blocking time** that overlaps an active booking must show a warning listing those bookings.
- **Auto-generate slots** (Default): staff enter start, end, length and price, and the system creates the rows. For example 06:00-00:00 at 90 minutes gives 12 slots. Active slots with the same start and end are skipped, and time too short for a full slot is left unused. No schema change is needed.
- **Price preview** (Default): choose a date and see each slot's final price.

---

## 11. Open questions

Ask the owner before building the affected part.

1. **Do prices differ by sport?** If yes, add a nullable `sportId` to `PricingRule` (null = all sports).
2. Decided: the advance is 500 taka. See section 9.
3. Decided: refund rules are in section 9.
4. Decided: SSLCommerz for online payments, and cash. See section 9.
5. Decided: customers can book up to 7 days ahead. See section 8.
6. What are the real opening hours, slots and prices? The figures in this file are examples.
7. Decided: Express for the API and Next.js for the website.

---

## 12. Suggested build order

1. Prisma schema, migration with the section 5 SQL, and a seed for one `Field` and one `Admin`
2. Auth and role guards
3. Sport and slot management
4. Pricing function with unit tests
5. Slot listing and booking creation
6. Payments and the expiry job
7. Blocked time and special-day pricing screens
8. Reports

### Tests that must pass

- Two simultaneous requests for the same slot: exactly one succeeds.
- Overlapping slots cannot both be booked. Back-to-back slots can.
- A booking on blocked time is rejected.
- An expired `Pending` booking frees the slot, even if the job has not run yet.
- Price: base, weekday rule, special date over weekday, slot-specific over all-slots on a tie.
- A slot crossing midnight gets the correct timestamps and business-date price.
- Changing a slot's price or time leaves existing bookings unchanged.
- Signup with `role: "Admin"` in the body creates a `Player`.
- A price sent by the client is ignored.
- The same transaction ID submitted twice creates one payment.
