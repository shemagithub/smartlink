# SmartLink Technologies

Electronics shop built with **Next.js**, **Tailwind CSS**, and **MySQL** (Prisma).

Backend code (Prisma, APIs, admin actions, payments) lives in the **`backend/`** folder. See `backend/README.md`.

## Features

- Responsive storefront for phones, laptops, watches, audio, and accessories
- Product catalog, category pages, search, cart, and checkout
- Admin panel for products, categories, brands, orders, pickup offices, subscribers, and store settings
- Live **XentriPay** payments (MoMo + cards) with webhook confirmation
- Orders and newsletter subscribers saved to MySQL
- SEO metadata, JSON-LD, sitemap, and robots rules

## Setup

1. Start MySQL and create the database (once):

```bash
mysql -u root -e "CREATE DATABASE IF NOT EXISTS smartlink CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
```

2. Copy env and install:

```bash
cp .env.example .env
npm install
npm run db:setup
```

3. Run the app:

```bash
npm run dev
```

- Store: [http://localhost:3000](http://localhost:3000)
- Admin: [http://localhost:3000/admin](http://localhost:3000/admin)

Default admin login (from `.env`):

- Email: `admin@smartlink.rw`
- Password: `SmartLink2026!`

## XentriPay (production)

Set these in `.env` from the XentriPay merchant dashboard:

```bash
XENTRIPAY_BASE_URL="https://xentripay.com"
XENTRIPAY_API_KEY="..."
XENTRIPAY_WEBHOOK_SECRET="..."
XENTRIPAY_BUSINESS_ACCOUNT_ID="..."
NEXT_PUBLIC_SITE_URL="https://your-domain.com"
```

Register the webhook URL (HTTPS, public):

`POST https://xentripay.com/api/webhooks/set`

- Endpoint on this app: `/api/webhooks/xentripay`
- Subscribe at least to: `COLLECTION_SUCCESSFUL`, `COLLECTION_FAILED`, `CHECKOUT_SUCCESSFUL`, `CHECKOUT_FAILED`
- Save the returned `secret` into `XENTRIPAY_WEBHOOK_SECRET`

Checkout flow:

1. Customer chooses delivery/pickup and contact details
2. Pays with MoMo (phone prompt) or card (XentriPay / Urubuto page)
3. Order is stored in MySQL as `awaiting_payment`, then marked `paid` via status poll + webhook

## Scripts

- `npm run dev` — development server
- `npm run build` — production build
- `npm run start` — serve production build
- `npm run db:setup` — push schema + seed catalog/admin
- `npm run db:seed` — re-seed data
- `npm run db:studio` — open Prisma Studio
- `npm run lint` — ESLint
