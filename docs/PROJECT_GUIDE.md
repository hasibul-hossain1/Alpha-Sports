# Alpha Sports · Project guide

Alpha Sports manages reservations for one turf business with one field in Bangladesh. Players book online. Staff enter phone and walk-in reservations on the same calendar. A customer chooses a business date, a slot, and a sport. The server supplies the field.

The [Turf Booking System Spec](TURF_BOOKING_SPEC.md) is the source of truth for product decisions. Follow its **Decided** rules, keep **Default** recommendations easy to change, and resolve [open questions](TURF_BOOKING_SPEC.md#11-open-questions) with the owner before building the affected feature. The [README](../README.md) walks through a booking. The [hiring brief](_Web%20Instructor%20Trainee.md) covers submission requirements.

## Roles and dashboards

Public registration always creates a `Player`, regardless of any role sent by the client. Only an `Admin` can change roles. Enforce permissions and booking ownership in the API. Use the [permissions table](TURF_BOOKING_SPEC.md#2-roles) when implementing each operation.

| Role | Planned dashboard | Example summary from the database |
| --- | --- | --- |
| Player | Personal reservations, cancellations, and payment history | Next booking and balance due |
| Staff | Daily schedule, all reservations, cash collection, slots, sports, and closures | Today’s confirmed sessions and cash received |
| Admin | Staff tools plus user management, field settings, pricing rules, refunds, and reports | Revenue and refunds for a selected period |

## Implementation sequence

The current frontend uses Next.js, React, TypeScript, and Tailwind CSS. The backend uses Node.js, Express, and TypeScript. Mount new modules under the existing [`/api/v1` router](../backend/src/app/routes/api.routes.ts) and use Zod for request validation.

1. **Database.** Use PostgreSQL and Prisma. Start with the [schema](TURF_BOOKING_SPEC.md#4-prisma-schema) and [SQL constraints](TURF_BOOKING_SPEC.md#5-constraints-to-add-by-raw-sql). Seed one field and an initial admin. Check the chosen Prisma version against the schema notes before generating migrations.
2. **Accounts.** Support email/password and Google sign-in. Require a mobile number at registration and verify JWT sessions on private APIs. Check roles and ownership, then return users to their intended page after sign-in.
3. **Schedule.** Let staff and admins create, edit, and deactivate sports and reusable slots. Validate slots against opening hours. Preserve historical references by deactivating entries. Warn staff when edits affect slots with upcoming reservations.
4. **Prices.** Calculate a whole-taka price per slot on the server. Apply the highest-priority matching rule, prefer a slot-specific rule on a tie, and fall back to the base price. Reject conflicting rules as described in [pricing](TURF_BOOKING_SPEC.md#7-pricing).
5. **Reservations.** List availability for the selected business date and recheck it when saving. Record the exact times and total price on each booking. For a customer without an account, require a name and phone number, set `userId` to `null`, and set `createdById` to the staff member’s ID.
6. **Payments and expiry.** Record advances, balances, and refunds separately. Implement the [booking transitions](TURF_BOOKING_SPEC.md#status-transitions) and expire overdue holds every minute. Verify sandbox payments with the selected provider before confirming an online reservation.
7. **Operations.** Add closure and special-pricing screens, then revenue reports. Show staff which active bookings overlap a proposed closure.

## Rules to enforce on the server

### Time and availability

Use `Asia/Dhaka` for the business calendar and UTC for stored timestamps. A slot that ends at or before its start time ends the next day. For overnight opening hours, early-morning slots belong to the previous business day for pricing. See [time rules](TURF_BOOKING_SPEC.md#6-time-rules).

Active slot templates can overlap. A pending hold or confirmed booking reserves the full interval for every sport. A maintenance block also removes the interval from availability. Two sessions may meet at the same boundary.

In one transaction, lock the field row, validate the active slot and sport, and check that the start time is in the future. Expire any overdue overlapping holds, check closures, calculate the price, and insert the booking. Derive the field, times, amount, and status on the server. Use the same field lock when creating a closure. Map a `booking_no_overlap` violation to HTTP `409 Conflict`. See the [booking flow](TURF_BOOKING_SPEC.md#8-booking-flow).

### Payments

Store positive amounts in BDT. Count only `Paid` entries when calculating the balance. Subtract advances and balance payments from the booking total and add refunds back. Record the receiving staff member for cash. For online payments, verify the booking and amount with the provider and use the unique transaction ID to handle duplicate callbacks.

If a verified payment arrives after expiry, check the field again before confirming. Flag the payment for a refund if the time is taken. See [payments](TURF_BOOKING_SPEC.md#9-payments).

## Coding practices

- Use clear domain names and focused functions. Follow existing conventions and reuse logic when it fits. Add abstractions when a concrete use case calls for them.
- Keep Express startup in `bootstrap()` and app setup in `app.ts`. Validate configuration at startup, log the cause of startup failures, and exit with code `1`. Log the listening port after the server binds successfully.
- Validate request parameters, query strings, and bodies at the API boundary. Use client-side validation for immediate feedback and enforce the rules again on the server.
- Keep route handlers focused on HTTP input and output. Keep booking and payment rules in the relevant backend modules. Return consistent errors and keep stack traces, tokens, and credentials out of client responses.
- Keep secrets in environment variables. Document token storage and its rationale once authentication is implemented.
- Build responsive, accessible forms and slot controls. Include loading, empty, and error states. Show actionable booking conflicts and prevent duplicate submissions while a request is in progress.
- Support server-side search, filters, sorting, and pagination on the main listing.

## Verification

Use the [required regression cases](TURF_BOOKING_SPEC.md#tests-that-must-pass) for changes to booking, pricing, access, or payments. Include simultaneous online and counter bookings, overlapping and back-to-back slots, expired holds, midnight pricing, and duplicate payment callbacks. Check that players can access only their own bookings and that deployed private pages work on direct navigation and refresh.

On the personal PC, limit verification to lightweight source and diff review. Defer builds, automated tests, and runtime checks to the authorized office PC or remote CI. Record each deferred command and its revision as `PENDING — office PC/remote CI verification`.
