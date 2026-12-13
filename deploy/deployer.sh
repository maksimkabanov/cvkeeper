#!/bin/sh
# Entry point of the deployer service (deploy/docker-compose.yml). Every DEPLOY_INTERVAL seconds it
# fast-forwards this checkout to origin/main, pulls the images and, when either changed, recreates the
# changed services. It leaves itself out: after a change to the deployer service run
# `docker compose up -d deployer` by hand.
set -u

log() { echo "$(date -u '+%Y-%m-%dT%H:%M:%SZ') deployer: $*"; }

apk add --no-cache git >/dev/null || { log "cannot install git"; exit 1; }
# The checkout belongs to the host user
git config --global --add safe.directory '*'

interval=${DEPLOY_INTERVAL:-60}
last=""

while true; do
  git -C .. fetch --quiet origin main && git -C .. reset --quiet --hard origin/main \
    || log "git update failed"

  services=$(docker compose config --services | grep -vx deployer)
  # shellcheck disable=SC2086
  if docker compose pull --quiet $services; then
    images=$(docker compose config --images | sort -u)
    # shellcheck disable=SC2086
    current="$(git -C .. rev-parse HEAD) $(docker image inspect --format '{{.Id}}' $images | tr '\n' ' ')"
    if [ "$current" != "$last" ]; then
      log "deploying $(git -C .. rev-parse --short HEAD)"
      # shellcheck disable=SC2086
      if docker compose up -d --remove-orphans $services; then
        last=$current
        docker image prune -f >/dev/null
        log "up to date"
      else
        log "compose up failed, retrying next round"
      fi
    fi
  else
    log "image pull failed, retrying next round"
  fi

  sleep "$interval"
done
