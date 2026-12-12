# Deploy SmartLink on cPanel → https://www.smartlink.rw/

This is a **Next.js + MySQL** app. You need cPanel with **Setup Node.js App** and a **MySQL** database (HDEV Node hosting works). Plain PHP-only hosting will not run this site.

Use **Node.js 20.x** (or newer LTS) in cPanel.

---

## Quick overview

1. Create MySQL database  
2. Upload & extract `smartlink-cpanel.zip`  
3. Create `.env` from `.env.example`  
4. Create Node.js app (startup file: `server.js`)  
5. `npm install` → database setup → `npm run build` → Restart  
6. Point **www.smartlink.rw** at the Node app + enable SSL  

---

## 1. Create the MySQL database

1. Log in to **cPanel** (HDEV: https://hosting.hdev.rw/).
2. Open **MySQL Databases**.
3. Create a database (example name: `smartlink`).
4. Create a MySQL user with a strong password.
5. Add the user to the database with **ALL PRIVILEGES**.
6. Note the **full** names — cPanel often prefixes them, e.g. `hdevuser_smartlink`.

Connection string format:

```text
mysql://FULL_USERNAME:PASSWORD@localhost:3306/FULL_DATABASE_NAME
```

---

## 2. Upload and extract the zip

1. cPanel → **File Manager**.
2. Go to your home directory (example: `/home/USERNAME/`).
3. Create a folder named **`smartlink`** (best **outside** `public_html`).
4. Upload **`smartlink-cpanel.zip`** into that folder.
5. Right-click the zip → **Extract**.
6. Confirm you see `package.json`, `server.js`, `src/`, `backend/`, `.env.example`, `DEPLOY-CPANEL.md`.

If extract created an extra nested folder, move all files up so `server.js` is directly in `/home/USERNAME/smartlink/`.

---

## 3. Create the `.env` file

1. Inside `smartlink`, copy `.env.example` and rename the copy to **`.env`**.
2. Edit `.env` and set at least:

| Variable | Value for live site |
|----------|---------------------|
| `DATABASE_URL` | MySQL URL from step 1 |
| `ADMIN_EMAIL` | e.g. `admin@smartlink.rw` |
| `ADMIN_PASSWORD` | Strong password for `/admin` |
| `ADMIN_SESSION_SECRET` | 32+ random characters |
| `CUSTOMER_SESSION_SECRET` | Another 32+ random characters |
| `NEXT_PUBLIC_SITE_URL` | **`https://www.smartlink.rw`** (no trailing slash) |
| `XENTRIPAY_*` | Your live XentriPay keys |
| `SMTP_*` | Password for `info@smartlink.rw` (host `node1.hdevtech.cloud`, port `465`) |

Save the file. Do **not** leave `NEXT_PUBLIC_SITE_URL` as localhost.

---

## 4. Create the Node.js application

1. cPanel → **Setup Node.js App** → **Create Application**.
2. Use these settings:

| Field | Value |
|-------|--------|
| Node.js version | **20.x** (or newest ≥ 20) |
| Application mode | **Production** |
| Application root | `smartlink` |
| Application URL | **www.smartlink.rw** (or `smartlink.rw`) — leave path empty |
| Application startup file | **`server.js`** |

3. Add environment variables in the Node app UI (recommended). At minimum:

- `NODE_ENV` = `production`
- `DATABASE_URL`
- `NEXT_PUBLIC_SITE_URL` = `https://www.smartlink.rw`
- Admin, SMTP, and XentriPay secrets (same as `.env`)

4. Click **Create**.

---

## 5. Install, database, and build

On the Node.js app page, copy the activation command (looks like):

```bash
source /home/USERNAME/nodevenv/smartlink/20/bin/activate && cd /home/USERNAME/smartlink
```

### Option A — SSH / cPanel Terminal (recommended)

```bash
# 1) Activate the Node app environment (paste from cPanel)
source /home/USERNAME/nodevenv/smartlink/20/bin/activate && cd /home/USERNAME/smartlink

# 2) Install packages
npm install

# 3) Database schema + seed
npx prisma generate --schema backend/prisma/schema.prisma
npx prisma db push --schema backend/prisma/schema.prisma
npm run db:seed

# 4) Build Next.js
npm run build
```

Then in **Setup Node.js App** → **Restart**.

### Option B — No SSH

1. Click **Run NPM Install** on the Node app page.
2. You still need `prisma db push` and `npm run build` once — enable SSH briefly or ask HDEV support to run the commands above.

Without a successful **`npm run build`**, the site will not start (no `.next` folder).

---

## 6. Domain + SSL for https://www.smartlink.rw/

1. In **Setup Node.js App**, Application URL should be the domain you want live.
2. cPanel → **SSL/TLS Status** (or Let’s Encrypt) → issue a certificate for:
   - `smartlink.rw`
   - `www.smartlink.rw`
3. Redirect apex ↔ www consistently (pick one canonical URL).  
   This project expects: **`https://www.smartlink.rw`**
4. Confirm `NEXT_PUBLIC_SITE_URL=https://www.smartlink.rw` and restart the Node app.

Do **not** replace the Node app with static files only in `public_html` — Next.js must run as the Node process.

---

## 7. Go-live checklist

1. Open https://www.smartlink.rw/ — storefront loads.  
2. Open https://www.smartlink.rw/admin — login with admin credentials.  
3. Test checkout (MoMo/card) and confirm payment email + PDF receipt.  
4. Register XentriPay webhook to your live URL, e.g.  
   `https://www.smartlink.rw/api/webhooks/xentripay`  
5. Confirm mail from `info@smartlink.rw` still works.

---

## Updating the site later

1. Upload a new `smartlink-cpanel.zip` (or changed files) into `/home/USERNAME/smartlink`.
2. SSH:

```bash
source /home/USERNAME/nodevenv/smartlink/20/bin/activate && cd /home/USERNAME/smartlink
npm install
npx prisma db push --schema backend/prisma/schema.prisma
npm run build
```

3. **Restart** the Node.js app.

---

## Common problems

| Problem | Fix |
|---------|-----|
| 503 / app won’t start | Startup file = `server.js`; run `npm run build`; Restart |
| Database error | Check cPanel-prefixed DB user/name in `DATABASE_URL` |
| Blank CSS / missing assets | Rebuild with `npm run build` |
| Emails not sending | SMTP port `465`, `SMTP_SECURE=true`, correct mailbox password |
| Build runs out of memory | Ask HDEV to raise limit, or build on a stronger machine and upload `.next` |
| Wrong Node version | Use Node **20+** |

---

## What’s in the zip

- App source (`src/`, `backend/`, `public/`)
- `server.js` — cPanel / Passenger startup
- `package.json` + lockfile
- `.env.example` — copy to `.env` on the server
- This guide

**Not included:** `node_modules`, `.next`, `.git`, your real `.env` (secrets stay off the zip).
