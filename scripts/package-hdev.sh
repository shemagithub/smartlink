#!/usr/bin/env bash
# Package SmartLink exactly like the HDEV Deploys / GitHub Actions sample.
set -euo pipefail
cd "$(dirname "$0")/.."

export NEXT_PUBLIC_SITE_URL="${NEXT_PUBLIC_SITE_URL:-https://smartlink.rw}"
export NODE_ENV=production

echo "==> Building (standalone)…"
npm run build

STAGING="${TMPDIR:-/tmp}/smartlink-hdev-out"
echo "==> Packaging into ${STAGING}…"
rm -rf "$STAGING"
mkdir -p "$STAGING/.next"

# Same steps as HDEV sample workflow
cp -R .next/standalone/. "$STAGING/"
rm -f "$STAGING/.env" "$STAGING"/.env.*
rm -rf "$STAGING/.next/static"
cp -R .next/static "$STAGING/.next/static"
rm -rf "$STAGING/public"
cp -R public "$STAGING/public"

# Extra: prisma for one-time SSH db push
mkdir -p "$STAGING/backend"
cp -R backend/prisma "$STAGING/backend/prisma"

COPYFILE_DISABLE=1 tar -czf artifact.tar.gz -C "$STAGING" .
cp -f artifact.tar.gz smartlink-hdev-build.tar.gz
rm -rf "$STAGING"

echo "==> Done — upload this on Deploys → Upload a build:"
ls -lh artifact.tar.gz
