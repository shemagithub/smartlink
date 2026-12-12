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
- Admin, SMTP, XentriPay, and `XENTRIPAY_PAYOUT_EMAIL`

Save.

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

## B. Deploy via GitHub Actions (recommended — avoids 408 upload timeouts)

Manual **Deploys → Upload** often fails with **408** on ~48 MB archives. Use CI instead.

### 1) Save the deploy token in GitHub

1. HDEV **Deploys** → **+ Create token** (copy it once).
2. GitHub repo → **Settings** → **Secrets and variables** → **Actions**.
3. **New repository secret**
   - Name: `HDEV_DEPLOY_TOKEN`
   - Value: paste the token (starts with `hdd_…`)
4. Keep production secrets in HDEV **Environment** (not required in GitHub for deploy).

### 2) Workflow file

Already in the project: `.github/workflows/deploy-hdev.yml`  
It builds on Node 22, packages standalone `artifact.tar.gz`, and POSTs to:

`https://hosting.hdev.rw/api/deploy/cmxi5g2yi01en32jh4vq60oah`

### 3) Push to `main`

```bash
git add .github/workflows/deploy-hdev.yml
git commit -m "Add HDEV Panel deploy workflow"
git push origin main
```

Or run it manually: GitHub → **Actions** → **Deploy to HDEV Panel** → **Run workflow**.

### 4) After a green deploy

HDEV **Processes** → Restart **web** if the site does not flip automatically.

---

## B2. Manual Deploys tab (fallback)

1. Open **Deploys**.
2. **Upload a build** → choose **`artifact.tar.gz`**.
3. Note: `SmartLink live`.
4. **Upload and deploy** — if you see **408**, use GitHub Actions (section B) instead.
5. **Processes** → **Restart** `web`.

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
- https://smartlink.rw/admin
- https://smartlink.rw/admin/finance
- Webhook: `https://smartlink.rw/api/webhooks/xentripay`

If wallet/payouts show auth errors, fix `XENTRIPAY_API_KEY` / IP allowlist in the XentriPay dashboard.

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
