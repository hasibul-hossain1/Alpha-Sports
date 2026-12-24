# Alpha Sports website

The public booking site and the dashboards for players, staff, and admins. The [main README](../README.md) covers the project, its setup, and where the sign-in token is kept.

```sh
cp .env.example .env.local
pnpm install
pnpm dev
```

The [backend](../backend/) must run too. `API_URL` in `.env.local` holds its address.

## Where things are

| Folder | What it holds |
| --- | --- |
| `src/app` | The pages. `(site)` is public, and `dashboard` needs a signed-in user. `api/v1` forwards calls to the backend. |
| `src/features` | One folder per topic, such as `booking` or `payment`, with its components, API hooks, and types |
| `src/components` | Pieces that several features share. `ui` holds the shadcn components. |
| `src/store` | The Redux store and the RTK Query setup |
| `src/lib` | Small helpers for dates, money, form rules, and page addresses |

## How a page gets its data

1. A page in `src/app` shows a component from `src/features`.
2. The component calls an RTK Query hook, such as `useListBookingsQuery`.
3. The hook calls `/api/v1/...` on this website, and the route handler passes the call on with the user's token.
4. A change, such as recording cash, marks the related data as old. RTK Query then loads it again wherever it is shown.

## Adding a dashboard page

Create the page under `src/app/dashboard`, then add it to `src/features/dashboard/navigation.ts` with the roles that may open it. The sidebar and the access check both read that file.
