# Machine Spirit

The Machine Spirit public site and private LP staging portal.

## Getting Started

Install dependencies and run the development server:

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser.

## LP portal

`/lp-login` is an email magic-link sign-in. Links are issued only for addresses in the LP allowlist or any exact `@machinespirit.com` address. Configure it with server-only environment variables:

```bash
NEXT_PUBLIC_SUPABASE_URL="https://<project>.supabase.co"
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY="..."
LP_SESSION_SECRET="a-random-secret-at-least-32-bytes-long"
```

`LP_SESSION_SECRET` is used to authenticate the server-side allowlist check. Leftover `LP_PORTAL_PASSWORD` values are ignored. The browser keeps the Supabase refresh-token cookie (400-day max-age) until the investor signs out or the refresh token expires. Staging data comes from an approved snapshot of the private Drive Schedule of Investments.

Run the checks with:

```bash
pnpm lint
pnpm exec tsc --noEmit
pnpm build
PLAYWRIGHT_BASE_URL=http://localhost:3000 pnpm exec playwright test --config=playwright.lp.config.ts
```

See [docs/LP_PORTAL.md](docs/LP_PORTAL.md) for the security boundary and Drive publication workflow.

## Production

Portal access is individual and allowlisted. Do not put LP personal data in this repository.
