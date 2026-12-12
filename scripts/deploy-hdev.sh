#!/usr/bin/env bash
# Deploy SmartLink to HDEV (backend-2@node1.hdevtech.cloud)
# Prereqs in HDEV panel:
#   1) SSH and SFTP → Set password  OR  Add SSH key (save the key)
#   2) Environment tab → paste vars from .env.hdev (or this script uploads .env)
#   3) Settings → start command: node server.js
set -euo pipefail
cd "$(dirname "$0")/.."

HOST="${HDEV_HOST:-node1.hdevtech.cloud}"
USER="${HDEV_USER:-backend-2}"
PASS="${HDEV_SSH_PASSWORD:-}"
KEY="${HDEV_SSH_KEY:-$PWD/ssh}"
ENV_FILE="${HDEV_ENV_FILE:-$PWD/.env.hdev}"
REMOTE_HOME="/home/${USER}"

if [[ ! -f artifact.tar.gz ]]; then
  echo "==> Building artifact…"
  NEXT_PUBLIC_SITE_URL=https://smartlink.rw ./scripts/package-hdev.sh
fi

if [[ ! -f "$ENV_FILE" ]]; then
  echo "Missing $ENV_FILE — create it with production secrets."
  exit 1
fi

ssh_cmd() {
  if [[ -n "$PASS" ]]; then
    sshpass -p "$PASS" ssh -o PreferredAuthentications=password -o PubkeyAuthentication=no \
      -o StrictHostKeyChecking=accept-new "$@"
  elif [[ -f "$KEY" ]]; then
    chmod 600 "$KEY"
    ssh -i "$KEY" -o IdentitiesOnly=yes -o StrictHostKeyChecking=accept-new "$@"
  else
    ssh -o StrictHostKeyChecking=accept-new "$@"
  fi
}

scp_cmd() {
  if [[ -n "$PASS" ]]; then
    sshpass -p "$PASS" scp -o PreferredAuthentications=password -o PubkeyAuthentication=no \
      -o StrictHostKeyChecking=accept-new "$@"
  elif [[ -f "$KEY" ]]; then
    chmod 600 "$KEY"
    scp -i "$KEY" -o IdentitiesOnly=yes -o StrictHostKeyChecking=accept-new "$@"
  else
    scp -o StrictHostKeyChecking=accept-new "$@"
  fi
}

echo "==> Checking SSH to ${USER}@${HOST}…"
ssh_cmd "${USER}@${HOST}" 'echo connected; pwd; ls -la'

STAMP="$(date +%Y%m%d-%H%M%S)"
REMOTE_RELEASE="${REMOTE_HOME}/releases/${STAMP}"

echo "==> Uploading artifact + env…"
ssh_cmd "${USER}@${HOST}" "mkdir -p ${REMOTE_HOME}/releases ${REMOTE_HOME}/shared"
scp_cmd artifact.tar.gz "${USER}@${HOST}:${REMOTE_HOME}/releases/artifact-${STAMP}.tar.gz"
scp_cmd "$ENV_FILE" "${USER}@${HOST}:${REMOTE_HOME}/shared/.env"

echo "==> Extracting release…"
ssh_cmd "${USER}@${HOST}" bash -s <<EOF
set -euo pipefail
mkdir -p "${REMOTE_RELEASE}" "${REMOTE_HOME}/shared/uploads"
tar -xzf "${REMOTE_HOME}/releases/artifact-${STAMP}.tar.gz" -C "${REMOTE_RELEASE}"
ln -sfn "${REMOTE_HOME}/shared/.env" "${REMOTE_RELEASE}/.env"
# Point current at new release (HDEV nginx serves /home/backend-2/current)
if [[ -L current || -d current || ! -e current ]]; then
  ln -sfn "${REMOTE_RELEASE}" "${REMOTE_HOME}/current"
fi
cd "${REMOTE_HOME}/current"
# Prisma schema push (needs DB env)
if command -v npx >/dev/null 2>&1; then
  npx --yes prisma db push --schema backend/prisma/schema.prisma --skip-generate || true
fi
ls -la
test -f server.js && test -d .next/static && echo "release looks good"
test -d "${REMOTE_HOME}/shared/uploads" && echo "shared uploads ready"
EOF

echo "==> Done."
echo "In HDEV panel: Processes → Restart web  (or Overview → Restart)"
echo "Then open https://smartlink.rw/"
