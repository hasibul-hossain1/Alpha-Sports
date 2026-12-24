# Authentication API

All paths below start with `/api/v1/auth`. Send request bodies as JSON. Every response includes `statusCode`, which matches its HTTP status. Successful responses also have `success: true`, `message`, and `data`. Errors include `success: false`, `message`, and `error.code`. Validation errors also include `error.details`.

| Method and path | Request | Success response data |
| --- | --- | --- |
| `POST /sign-up` | `name`, `email`, `mobileNumber`, `password` | `201` with the new Player profile |
| `POST /sign-in` | `email`, `password` | `200` with `user`, `accessToken`, `tokenType`, and `expiresIn` in seconds |
| `POST /google` | Google Identity Services `credential`, plus `mobileNumber` when creating an account | Same fields as password sign-in |
| `POST /google/link` | `credential` and a valid bearer token | `200` with the updated profile |
| `GET /me` | Valid bearer token | `200` with `user` |
| `POST /verify-email` | `token` from the emailed link | `200` with `data: null` |
| `POST /verify-email/resend` | Valid bearer token | `200` with `data: null` after the email is sent |
| `POST /forgot-password` | `email` | `200` with `data: null`, whether or not the account exists |
| `POST /reset-password` | `token` from the emailed link and the new `password` | `200` with `data: null`. Signs the user out everywhere. |
| `POST /sign-out` | Bearer token | `200` with `data: null` after the session is revoked. Repeated calls are safe. |

Set `JWT_SECRET` and, for Google routes, `GOOGLE_CLIENT_ID` using [the environment example](../../../../.env.example). Generate the current Prisma contract and apply the auth migration before using the endpoints.

Emails are sent with Resend. Set `RESEND_API_KEY`, `EMAIL_FROM`, and `FRONTEND_URL`. The links open `/verify-email?token=...` and `/reset-password?token=...` on the frontend, and those pages post the token to the API. Verification links work for 24 hours. Reset links work once, for 30 minutes. Sign-up sends the verification email. Users can sign in before verifying, and `emailVerifiedAt` in the profile shows whether they have.

Send the access token in the `Authorization: Bearer <token>` header. A token works for 7 days. The website keeps it in an `httpOnly` cookie that page scripts cannot read, and adds the header on its own server. The API stores the JWT's session ID, account ID, and expiry in PostgreSQL, which lets sign-out revoke one session without signing the user out on every device. Auth responses use `Cache-Control: no-store`.

Passwords must have at least 8 characters and fit bcrypt's 72-byte input limit. Mobile numbers use E.164 format. Bangladeshi mobile numbers entered as `01XXXXXXXXX` are normalized to `+8801XXXXXXXXX`. Providing a number does not verify ownership of it.

For Google sign-in, POST the ID token from the Google Identity Services JavaScript callback. Once an account is linked, Google's stable subject ID finds it. Before that, the email decides:

- **No account has the email:** the API answers `MOBILE_NUMBER_REQUIRED`. Send the same credential with a `mobileNumber` to create a Player account.
- **An account has it, and Google runs the address (Gmail or Google Workspace):** the API links Google and signs the user in. The account's password keeps working, even if the email was never verified before.
- **An account has it, and Google does not run the address:** the API answers `GOOGLE_LINK_REQUIRED`, because the address may have a new owner by now. The user signs in with the password and then links Google with `POST /google/link`.
