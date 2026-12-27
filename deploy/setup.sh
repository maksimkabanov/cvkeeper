#!/bin/sh
# One-time setup of a stack on this machine (see deploy/README.md). Needs only git, openssl and Docker.
# Run from a checkout used only for this stack: the deployer resets it to the latest commit of its branch every minute.
#
#   deploy/setup.sh             production
#   deploy/setup.sh staging     staging, in a checkout of its own
#
# The first run writes deploy/.env with fresh secrets and stops; put TUNNEL_TOKEN (and, for production, SMTP_PASS) in it
# and run again.
set -eu

cd "$(dirname "$0")"
root=$(cd .. && pwd)

stack=${1:-production}
case "$stack" in
  production) project=cvkeeper-prod ;;
  staging) project=cvkeeper-staging ;;
  *) echo "Unknown stack '$stack': production or staging"; exit 1 ;;
esac

# An .env of the other stack, or a second checkout of the same one, would take over the containers of a running stack
if [ -f .env ]; then
  written=production
  ! grep -q '^COMPOSE_FILE=.*staging' .env || written=staging
  [ "$written" = "$stack" ] || { echo "$(pwd)/.env is of $written, not of $stack."; exit 1; }
fi
others=$(docker ps --all --filter "label=com.docker.compose.project=$project" \
  --format '{{.Label "com.docker.compose.project.working_dir"}}' | sort -u | grep -vxF "$(pwd)" || true)
[ -z "$others" ] || { echo "The $stack stack already runs from $others."; exit 1; }

if [ ! -f .env ]; then
  umask 077
  {
    echo "# Secrets of the $stack stack (deploy/docker-compose.yml). Never commit; back it up somewhere safe."
    echo "DEPLOY_ROOT=$root"
    echo "POSTGRES_USER=cvkeeper"
    echo "POSTGRES_PASSWORD=$(openssl rand -hex 24)"
    echo "# Role of api in the database (db-roles.sh)"
    echo "API_DB_PASSWORD=$(openssl rand -hex 24)"
    # In a container, so the server needs no Node.js of its own
    docker run --rm -v "$root/scripts:/scripts:ro" node:22-alpine node /scripts/generate-jwt-keys.mjs
    echo
    echo "# Token of the Cloudflare Tunnel (Zero Trust > Networks > Tunnels)"
    echo "TUNNEL_TOKEN="
    echo
    if [ "$stack" = staging ]; then
      echo "# What makes this stack staging and not production (deploy/README.md, Staging)"
      echo "COMPOSE_FILE=docker-compose.yml:docker-compose.staging.yml"
      echo "DEPLOY_BRANCH=main"
      echo "DEPLOY_ENVIRONMENT=staging"
      echo "DEPLOY_SITE_URL=https://cvkeeper-staging.maxkab.com"
      echo
      echo "# Mailpit, which takes any login"
      echo "SMTP_HOST=mail"
      echo "SMTP_PORT=587"
      echo "SMTP_SECURE=false"
      echo "SMTP_USER=staging"
      echo "SMTP_PASS=staging"
      echo "MAIL_FROM=CVKeeper Staging <staging@example.com>"
      echo
    else
      echo "# Production runs the branch production; a release moves it (deploy/README.md, Releases)"
      echo "DEPLOY_BRANCH=production"
      echo
      echo "# Resend SMTP for verification codes (deploy/README.md, Mail): the API key goes into SMTP_PASS"
      echo "SMTP_HOST=smtp.resend.com"
      echo "SMTP_PORT=465"
      echo "SMTP_USER=resend"
      echo "SMTP_PASS="
      echo "MAIL_FROM=CVKeeper <no-reply@maxkab.com>"
      echo "# The name of the stack's own mail server: the PTR record of this server's IP must give it"
      echo "MAIL_HOSTNAME=mail.maxkab.com"
      echo
    fi
    echo "# Cloudflare Turnstile, the sign-up captcha (deploy/README.md, Sign-up captcha); off while both are empty"
    echo "TURNSTILE_SITE_KEY="
    echo "TURNSTILE_SECRET_KEY="
    echo
    echo "# Sign-in with Google (deploy/README.md, Sign-in with Google); off while both are empty"
    echo "GOOGLE_CLIENT_ID="
    echo "GOOGLE_CLIENT_SECRET="
    echo
    echo "# Claude API key that reads uploaded resume files (deploy/README.md, Reading resume files); off while empty"
    echo "ANTHROPIC_API_KEY="
    echo
    echo "# Off-site backups (deploy/README.md, Off-site backups); while empty, nothing leaves this machine"
    echo "OFFSITE_S3_ENDPOINT="
    echo "OFFSITE_S3_BUCKET="
    echo "OFFSITE_S3_ACCESS_KEY_ID="
    echo "OFFSITE_S3_SECRET_ACCESS_KEY="
    echo "OFFSITE_AGE_RECIPIENT="
    echo "OFFSITE_PING_URL="
    echo
    echo "# Token for the deploy status on GitHub (deploy/README.md, Deploy status); while empty, nothing is reported"
    echo "GITHUB_DEPLOY_TOKEN="
    echo
    echo "# Optional: pin every app image to one build, e.g. sha-<commit>, to roll back"
    echo "# IMAGE_TAG=sha-"
  } > .env
  echo "Wrote $(pwd)/.env with new secrets."
fi

if ! grep -Eq '^TUNNEL_TOKEN=.+' .env; then
  echo "Put the Cloudflare Tunnel token into $(pwd)/.env (TUNNEL_TOKEN=...), then run this script again."
  exit 1
fi

if ! grep -Eq '^SMTP_PASS=.+' .env; then
  echo "Put the Resend API key into $(pwd)/.env (SMTP_PASS=...), then run this script again."
  exit 1
fi

# In braces, so that sh has read all of it before the checkout, and this script with it, moves to another commit
{
  # Without a pinned IMAGE_TAG, start with the commit the deployer will follow: the clone is on main, which may hold
  # code and migrations that production has not got yet
  IMAGE_TAG=$(sed -n 's/^IMAGE_TAG=//p' .env | tail -n 1)
  if [ -z "$IMAGE_TAG" ]; then
    branch=$(sed -n 's/^DEPLOY_BRANCH=//p' .env | tail -n 1)
    git fetch --quiet origin "${branch:-production}"
    git reset --quiet --keep "origin/${branch:-production}"
    IMAGE_TAG="sha-$(git rev-parse HEAD)"
  fi
  # The compose file has no usable default, so that nobody starts the stack by hand later; the deployer takes over from here
  export IMAGE_TAG

  # An .env from before the role of the database lacks its password, and without it compose does nothing at all
  grep -Eq "^API_DB_PASSWORD=.+" .env || printf '\n%s=%s\n' API_DB_PASSWORD "$(openssl rand -hex 24)" >>.env

  mkdir -p backups
  docker compose pull || { echo "No images of $IMAGE_TAG: if CI still builds them, run this script again later."; exit 1; }
  # api cannot sign in before its role is there. A release from before the roles has no such script.
  if [ -f db-roles.sh ]; then
    docker compose up -d postgres
    ./db-roles.sh
  fi
  docker compose up -d
  docker compose ps
  exit
}
