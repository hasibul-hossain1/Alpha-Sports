# Alpha Sports: Frontend design

Approved by the owner on 24 December 2026. The [booking spec](TURF_BOOKING_SPEC.md) stays the source of truth for business rules. This file covers the website, the dashboards, and the API changes they need.

## Why

Players need to see free times and book without phoning. Staff and admins need one place for the schedule, money, and setup. The project is also a hiring submission, so every requirement in the [hiring brief](_Web%20Instructor%20Trainee.md) must work, and the code must be simple enough to explain file by file.

**Not included:** more than one field, reviews, coupons, a dark theme, and a second language. The interface is in English because the API messages are.

## Decisions

| Topic | Decision | Why |
| --- | --- | --- |
| State | Redux Toolkit. RTK Query for everything from the API, one small slice for the booking being made. | Chosen by the owner. |
| Forms | React Hook Form with zod schemas that match the API's rules | Errors show while typing. The API still checks everything. |
| Components | shadcn/ui, lucide icons, Recharts through shadcn's chart | Chosen by the owner. |
| Animation | GSAP and Lenis on the public pages only | Dashboards stay fast and predictable. |
| Sign-in token | `httpOnly` cookie set by Next.js. The browser calls `/api/v1/*` on the website, and Next.js forwards the call to Express with the bearer token. | Page scripts cannot read the token, and a reload keeps the user signed in. |
| Payment | SSLCommerz online, and cash recorded by staff | Chosen by the owner. The brief requires a gateway, and SSLCommerz also takes bKash and Nagad. |

**Options not taken.** Keeping the token in `localStorage` needs less code, but any script on the page could read it. Fetching on the server with Server Actions would avoid Redux, which the owner asked for.

## Pages

| Who | Pages |
| --- | --- |
| Everyone | Home, Book (dates and slots), slot details, sign in, sign up, password reset, email verification |
| Player | Overview with the next game, my bookings, booking details with payment, profile |
| Staff | Today's schedule, all bookings, new booking for a phone customer, payments to check, slots, sports, closed times |
| Admin | Everything staff have, plus all payments, refunds, special prices, reports, users, field settings |

All roles share one dashboard layout. A single menu file lists each page with the roles that can see it, and the sidebar renders from that list. The sidebar collapses to icons on a computer and becomes a drawer on phones and tablets. The API enforces the same roles.

## Look

The colours and lettering come from the venue: painted brick, grass under floodlights, and stencilled field markings.

| Name | Value | Use |
| --- | --- | --- |
| Chalk | `#F3F6EE` | Page background, lettering on grass |
| Wall | `#2A2322` | Text, sidebar, footer |
| Turf | `#3E6B22` | Main buttons, links |
| Lit grass | `#C3DB4E` | Highlights on dark areas |
| Spray red | `#C23030` | Taken, cancelled, destructive actions |
| Spray blue | `#22719F` | The user's own bookings, information |

Big Shoulders Stencil is for the headline and page numerals only. Archivo is for everything else.

**The one bold moment** is the home page. It opens dark, the floodlights come on one after another, and the headline appears as if painted on the grass. This runs again each time the visitor comes back to that section. Today's free slots sit directly below it. A ball then rolls along a touchline as the visitor scrolls through the three booking steps. Everything else stays quiet, and visitors who prefer reduced motion get the finished page at once.

## API changes

- `GET /bookings/manage` and `GET /bookings/my` take `status`, `from`, `to`, `sort`, `page`, and `pageSize`. The first also takes `search`. Both return each booking's balance.
- `GET /bookings/:bookingId` returns one booking to its owner, staff, or an admin.
- `GET /payments` lists every payment for an admin, with search, filters, sorting, and pages.
- `DELETE /pricing-rules/:pricingRuleId` removes a special price. Bookings keep the price they were made at.
- `POST /payments/gateway/start` opens an SSLCommerz session. The return and IPN routes validate the payment with SSLCommerz before saving it.
- Sessions last 7 days instead of 1 hour. Signing out or being suspended still ends them at once.
- `TRUST_PROXY_HOPS` tells Express how many proxies sit in front of it, so that sign-in limits apply per visitor.

**Gateway rules**

1. A payment is saved only after SSLCommerz confirms it, using the amount SSLCommerz reports.
2. The same transaction is saved once, even when the return page and the IPN both arrive.
3. Starting a payment keeps the slot for another 10 minutes, up to 30 minutes after the booking was made.
4. If the money arrives after the hold ended, the booking is confirmed when the time is still free. Otherwise it stays expired and shows up under refunds.
5. SSLCommerz can mark a payment as risky. Staff check those by hand before the booking is confirmed.
6. If SSLCommerz does not answer, the API asks again every minute for a day. Until then the customer reads that the payment is not confirmed yet.
