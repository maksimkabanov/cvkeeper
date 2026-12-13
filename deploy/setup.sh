#!/bin/sh
# One-time setup of the production stack on this machine (see deploy/README.md).
# Run from a checkout used only for deployment: the deployer resets it to origin/main every minute.
#
#   deploy/setup.sh
#
# The first run writes deploy/.env with fresh secrets and stops; put TUNNEL_TOKEN in it and run again.
set -eu

cd "$(dirname "$0")"
root=$(cd .. && pwd)

if [ ! -f .env ]; then
  umask 077
  {
    echo "# Production secrets for deploy/docker-compose.yml. Never commit; back it up somewhere safe."
    echo "DEPLOY_ROOT=$root"
    echo "POSTGRES_USER=cvkeeper"
    echo "POSTGRES_PASSWORD=$(openssl rand -hex 24)"
    node ../scripts/generate-jwt-keys.mjs
    echo
    echo "# Token of the Cloudflare Tunnel (Zero Trust > Networks > Tunnels)"
    echo "TUNNEL_TOKEN="
    echo
    echo "# Optional: the SMTP service the stack's mail server relays through (deploy/README.md);"
    echo "# without it mail goes to Mailpit (http://localhost:8026)"
    echo "# MAIL_RELAYHOST=[smtp.mail.me.com]:587"
    echo "# MAIL_RELAYHOST_USERNAME="
    echo "# MAIL_RELAYHOST_PASSWORD="
    echo "# MAIL_RELAYHOST_TLS_LEVEL=encrypt"
    echo "# MAIL_FROM=CVKeeper <no-reply@maxkab.com>"
    echo
    echo "# Optional: pin every app image to one build, e.g. sha-<commit>, to roll back"
    echo "# IMAGE_TAG=main"
  } > .env
  echo "Wrote $(pwd)/.env with new secrets."
fi

if ! grep -Eq '^TUNNEL_TOKEN=.+' .env; then
  echo "Put the Cloudflare Tunnel token into $(pwd)/.env (TUNNEL_TOKEN=...), then run this script again."
  exit 1
fi

mkdir -p backups
docker compose pull
docker compose up -d
docker compose ps
