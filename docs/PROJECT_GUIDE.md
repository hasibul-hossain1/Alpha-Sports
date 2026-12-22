# Alpha Sports

Alpha Sports is a turf booking project for players who need to find a venue, see which hourly slots are available, and reserve a time. Turf owners manage their venues and booking requests. Admins manage accounts and review payments.

## Planned features

| Role | Main actions |
| --- | --- |
| Player | Search and filter turfs, view available slots and prices, book and pay online, and see booking and payment history. |
| Turf owner | Manage owned turf listings and availability, review booking requests, and approve or decline them. |
| Admin | View users, change roles, block accounts, and review platform payments. |

- Give each role its own dashboard with database-backed summaries, such as upcoming bookings, requests awaiting approval, or payment totals.
- Support email and password and Google sign-in. Use JWT authentication for private APIs and return users to their intended private page after login.
- Implement CRUD for turf listings and bookings. Enforce ownership and role permissions on the server. Support server-side search, filtering, sorting, and pagination for turf listings.
- Let players select a slot, make a sandbox payment, and follow its status in their booking history. Verify payment on the server before confirming the booking. The server enforces which roles can change a booking's status.
- Provide responsive pages with loading, empty, and error states. Deploy the client and API and verify that private routes also work when opened directly or refreshed.

The hiring brief covers the full submission requirements. [Web Instructor Trainee](_Web%20Instructor%20Trainee.md)

## Technology

- **Frontend:** Next.js, React, TypeScript, and Tailwind CSS.
- **Backend:** Node.js, Express, and TypeScript. Use the existing `/api/v1` router and Zod for request validation.
- **Database and payments:** Choose PostgreSQL or MongoDB and a sandbox payment gateway during implementation.

## Coding practices

- Use clear domain names and focused functions. Follow existing conventions and reuse logic when it fits. Add abstractions when a concrete use case calls for them.
- Keep Express startup in `bootstrap()` and app setup in `app.ts`. Validate configuration at startup, log the cause of startup failures, and exit with code `1`. Log the listening port after the server binds successfully.
- Validate request parameters, query strings, and bodies at the API boundary. Use client-side validation for immediate feedback and enforce the rules again on the server.
- Keep route handlers focused on HTTP input and output. Keep booking and payment rules in the relevant backend modules. Return consistent errors and keep stack traces, tokens, and credentials out of client responses.
- Check authentication, roles, and ownership on private API operations. Keep secrets in environment variables. Derive booking prices and payment amounts from server-side data.
- Prevent double booking at the database write boundary. Use a constraint or an atomic write that protects the slot when two requests arrive together. Document the scheduling time zone and use a consistent representation for stored times.
- Make payment processing safe to retry. Verify payment through the gateway, match it to the expected booking and amount, and record each verified payment once.
- In the frontend, use reusable accessible controls for forms and slot selection. Show actionable validation and booking conflict messages, and prevent accidental duplicate form submissions while a request is in progress.

## Verification

Review changes against the affected booking, access, and payment rules. For changes to those flows, verify relevant edge cases such as two players requesting the same slot, an owner editing another owner's turf, and repeated payment notifications.

On the personal PC, limit verification to lightweight source and diff review. Defer builds, automated tests, and runtime checks to the authorized office PC or remote CI. Record each deferred command and its revision as `PENDING — office PC/remote CI verification`.
