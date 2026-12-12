# SmartLink backend

Server-side code lives here so the Next.js `src/app` folder stays focused on pages and UI.

## Layout

```
backend/
  prisma/          # MySQL schema + seed
  lib/             # DB, auth, catalog, payments, XentriPay, uploads…
  actions/         # Admin server actions
  api/             # API route handlers (orders, payments, webhooks…)
```

## How Next.js uses it

Thin wrappers under `src/app/api/*/route.ts` and `src/app/actions/admin.ts` re-export from `@backend/*`.

Import backend modules with:

```ts
import { prisma } from "@backend/lib/db";
import { getStoreCompany } from "@backend/lib/settings";
```

## Common commands

```bash
npm run db:generate
npm run db:push
npm run db:seed
npm run db:studio
```
