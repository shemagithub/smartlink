# Deploy SmartLink on HDEV → https://smartlink.rw/

Panel: site **backend**, Next.js Node 22, preview `https://backend-2.hdevtech.cloud`.

Built archive (same layout as Deploys / GitHub Actions sample):

- **`/Users/mac/Desktop/artifact.tar.gz`**
- or project `artifact.tar.gz`

---

## A. One-time panel setup (required)

### 1) Environment

Open **Environment** and paste every line from your production env (also kept locally as `.env.hdev`, gitignored), including:

- `DATABASE_URL=mysql://backend_2_smartlink:…@localhost/backend_2_smartlink`
- `NEXT_PUBLIC_SITE_URL=https://smartlink.rw`
- `NODE_ENV=production`
- `UPLOAD_DIR=/home/backend-2/shared/uploads` (keeps logos/images across deploys)
- Admin, SMTP, XentriPay (`XENTRIPAY_API_KEY`, `XENTRIPAY_API_BASE`, `XENTRIPAY_WEBHOOK_SECRET`, …)
- SMTP on the node: `SMTP_HOST=localhost` (same-server mail). Newsletter subscribe + paid receipts use this.
- Google Search Console: `GOOGLE_SITE_VERIFICATION=8FCFkguXKZIYE6IBclFAZUJSRudQPgiImMPNUbWfyZU` (runtime). After deploy, confirm the homepage `<meta name="google-site-verification" …>` then submit `https://smartlink.rw/sitemap.xml` in Search Console.

**Critical — Build time vs runtime (HDEV checkbox):**

SmartLink is deployed as a **pre-built** `artifact.tar.gz` (`node server.js`). It is **not** rebuilt on HDEV when you only change Environment.

| Checkbox | When HDEV applies it |
|----------|----------------------|
| **Build time** ON | Next **panel build/deploy** only — **not** used by a running pre-built app |
| **Build time** OFF (runtime) | Next **process start / Restart web** |

For `XENTRIPAY_API_KEY` and almost every secret: **uncheck Build time**, leave **Restart the app after saving** checked, then **Save environment**.

If Build time stays checked, checkout shows: `XentriPay is not configured. Set XENTRIPAY_API_KEY…` even though the row is visible in the panel.

Only `NEXT_PUBLIC_*` (if any) need Build time, and those are already baked by GitHub Actions.

One-time on SSH (creates the persistent folder):

```bash
mkdir -p /home/backend-2/shared/uploads
```

If logo/favicon 404 after a deploy, reset to the bundled asset then re-upload in Admin → Settings:

```bash
mysql -u backend_2_smartlink -p backend_2_smartlink < scripts/fix-missing-uploads.sql
# or:
mysql -u backend_2_smartlink -p backend_2_smartlink -e "UPDATE StoreSetting SET logoUrl='/smartlink-logo.png', faviconUrl='/smartlink-logo.png' WHERE id='main';"
```

### 2) SSH access (pick one)

**SSH and SFTP** tab:

- Turn **Allow SSH and SFTP sign-in** ON.
- Either **Set password** (your password must show as set — “Not set” means password login is off),  
  **or** **Add key** → paste `ssh.pub` → name it → **save**.
- Host: `node1.hdevtech.cloud` · User: `backend-2` · Port `22`

### 3) Settings

- Start command: `node server.js`
- Health check: `/`
- Force HTTPS: on

### 4) Domains

`smartlink.rw` primary + SSL active (already OK in your panel).

---

## B. Deploy via GitHub Actions (recommended — avoids browser 408)

Repo: `https://github.com/shemagithub/smartlink`  
Workflow: `.github/workflows/deploy-hdev.yml` (runs on push to `main` or **Run workflow**).

### 1) Add the deploy token (once)

1. HDEV → **Deploys** → **Create token** → copy the token (shown once).
2. GitHub → **Settings** → **Secrets and variables** → **Actions** → **New repository secret**
   - Name: `HDEV_DEPLOY_TOKEN`
   - Value: paste the HDEV token
3. Save.

Also keep production env on HDEV **Environment** tab (not in GitHub).

### 2) Trigger deploy

```bash
git add .github/workflows/deploy-hdev.yml
git commit -m "Add HDEV Panel deploy workflow"
git push origin main
```

Or GitHub → **Actions** → **Deploy to HDEV Panel** → **Run workflow**.

Watch the job: Install → Build → Package → **Upload to HDEV Panel**.

### 3) After a green run

HDEV → **Deploys** history should show the deploy → **Processes** → Restart **web** if needed.

---

## B2. Manual upload (backup)

Browser upload often fails with **408** on large archives. Prefer GitHub Actions.

1. Open **Deploys**.
2. **Upload a build** → `artifact.tar.gz`.
3. Note: `SmartLink live`.
4. **Upload and deploy** → Restart **web**.

---

## C. Database once (SSH)

After SSH works:

```bash
ssh backend-2@node1.hdevtech.cloud
# or: ssh -i ./ssh backend-2@node1.hdevtech.cloud

cd /home/backend-2/current
npx prisma db push --schema backend/prisma/schema.prisma
# optional:
# npm run db:seed
```

Restart **web** again.

---

## D. Automate from your Mac (when SSH works)

```bash
# password login
HDEV_SSH_PASSWORD='your-ssh-password' ./scripts/deploy-hdev.sh

# or key login (after key is saved in the panel)
./scripts/deploy-hdev.sh
```

This uploads `artifact.tar.gz`, writes `shared/.env`, extracts a release, and points `current` at it. Still **Restart web** in the panel.

Rebuild only:

```bash
NEXT_PUBLIC_SITE_URL=https://smartlink.rw ./scripts/package-hdev.sh
```

---

## E. Go-live checks

- https://smartlink.rw/
- https://smartlink.rw/api/health → should show `"xentripay": true`
- https://smartlink.rw/admin
- https://smartlink.rw/admin/finance
- Webhook: `https://smartlink.rw/api/webhooks/xentripay`

If checkout returns **502** / auth errors, or wallet/payouts fail:

1. Set live env on HDEV **Environment** with **Build time unchecked** (runtime):
   - `XENTRIPAY_API_BASE=https://xentripay.com` (or `XENTRIPAY_BASE_URL`)
   - `XENTRIPAY_API_KEY=` active live key
   - `XENTRIPAY_WEBHOOK_SECRET=` from webhook registration
   - `XENTRIPAY_PAYOUT_EMAIL=` inbox that receives payout OTPs
   - `XENTRIPAY_BUSINESS_ACCOUNT_ID=` / `XENTRIPAY_WALLET_ID=` from the dashboard
2. Auth header is `X-XENTRIPAY-KEY`.
3. Admin payouts use `POST /api/admin/payouts` (not Server Actions on `/admin/*` — HDEV nginx returns 403 Access denied on those).
4. Restart **web** after env changes.

---

## Tab map

| Tab | Action |
|-----|--------|
| **Environment** | Production secrets |
| **Deploys** | Upload `artifact.tar.gz` |
| **Processes** | Restart `web` |
| **SSH and SFTP** | Set password or save SSH key |
| **Databases** | `backend_2_smartlink` |
| **Logs** | Debug start/crash |
| **Settings** | `node server.js` |
| **Web server** | Keep `proxy_pass http://hdev_backend_2` |
