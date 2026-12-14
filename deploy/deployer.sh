#!/bin/sh
# Entry point of the deployer service (deploy/docker-compose.yml). Every DEPLOY_INTERVAL seconds it
# fast-forwards this checkout to origin/main, pulls the images and updates every service whose image or
# configuration changed. It leaves itself out: after a change to the deployer service run
# `docker compose up -d deployer` by hand.
#
# A service is updated without downtime (a rolling update): a container of the new version starts next to the
# old one, and only once it is healthy does the old one stop. The gateway and the tunnel find both through
# Docker's DNS in the meantime (apps/gateway/nginx.conf). Services that must not run twice (STOP_FIRST) are
# stopped first and recreated, as `docker compose up` does.
set -u

log() { echo "$(date -u '+%Y-%m-%dT%H:%M:%SZ') deployer: $*"; }

interval=${DEPLOY_INTERVAL:-60}
# How long a new container may take to become healthy (auth and api migrate first)
health_timeout=${DEPLOY_HEALTH_TIMEOUT:-180}
# Wait before the old container stops: longer than the gateway caches a name (resolver valid=5s)
drain=${DEPLOY_DRAIN_SECONDS:-10}
# A database and its backup job must never run twice
stop_first=${DEPLOY_STOP_FIRST:-postgres backup}

# The image a service runs (`docker compose config --images` ignores a service argument)
image_of() {
  docker compose config | awk -v service="  $1:" '
    /^[^ ]/ { in_services = ($0 == "services:") }
    in_services && /^  [^ ]/ { current = $0 }
    in_services && current == service && /^    image: / { print $2; exit }'
}

# What a service's containers should be: its configuration hash and the id of its pulled image
wanted() {
  hash=$(docker compose config --hash "$1" | awk '{ print $2 }')
  image=$(docker image inspect --format '{{.Id}}' "$(image_of "$1")")
  echo "$hash $image"
}

# What a container is
actual() {
  docker inspect --format '{{index .Config.Labels "com.docker.compose.config-hash"}} {{.Image}}' "$1"
}

# Waits until a container is healthy (or, without a healthcheck, still running after a few seconds)
wait_healthy() {
  name=$(docker inspect --format '{{.Name}}' "$1" | sed 's|^/||')
  waited=0
  while [ "$waited" -lt "$health_timeout" ]; do
    state=$(docker inspect --format '{{.State.Status}} {{if .State.Health}}{{.State.Health.Status}}{{else}}none{{end}}' "$1")
    case "$state" in
      "running healthy") return 0 ;;
      "running none") [ "$waited" -ge 5 ] && return 0 ;;
      "running starting") ;;
      *) log "$name is $state"; return 1 ;;
    esac
    sleep 2
    waited=$((waited + 2))
  done
  log "$name did not become healthy in ${health_timeout}s"
  return 1
}

# Brings one service to the wanted state; returns non-zero if it could not
update() {
  service=$1
  want=$(wanted "$service")
  old=$(docker compose ps --all --quiet "$service")

  stale=""
  for id in $old; do
    [ "$(actual "$id")" = "$want" ] || stale="$stale $id"
  done
  # Nothing running yet, or nothing to change: let compose create or restart what is missing
  if [ -z "$old" ] || [ -z "$stale" ]; then
    docker compose up -d --no-deps "$service" >/dev/null 2>&1 || { log "$service: compose up failed"; return 1; }
    return 0
  fi

  case " $stop_first " in
    *" $service "*)
      log "$service: recreating"
      docker compose up -d --no-deps "$service" || return 1
      return 0
      ;;
  esac

  count=$(echo "$old" | wc -w)
  log "$service: starting the new version next to the old one"
  docker compose up -d --no-deps --no-recreate --scale "$service=$((count * 2))" "$service" >/dev/null 2>&1 \
    || { log "$service: could not start the new version"; }
  new=""
  for id in $(docker compose ps --all --quiet "$service"); do
    case " $old " in *" $id "*) ;; *) new="$new $id" ;; esac
  done

  ok=1
  [ -n "$new" ] || ok=0
  for id in $new; do
    wait_healthy "$id" || ok=0
  done
  if [ "$ok" = 0 ]; then
    log "$service: the new version is not healthy, keeping the old one"
    for id in $new; do
      docker logs --tail 20 "$id" 2>&1 | sed "s/^/  $service: /"
      docker rm -f "$id" >/dev/null
    done
    return 1
  fi

  log "$service: new version healthy, stopping the old one in ${drain}s"
  sleep "$drain"
  for id in $old; do
    # Compose's stop_grace_period is the container's StopTimeout: docker stop honours it
    docker stop "$id" >/dev/null && docker rm "$id" >/dev/null
  done
  log "$service: updated"
}

# Removes containers of services the compose file no longer has (what `docker compose up --remove-orphans` does)
remove_orphans() {
  # One line, space-separated: `case` below matches " name " in it
  known=" deployer $(echo "$1" | tr '\n' ' ') "
  project=$(docker compose config | sed -n 's/^name: //p')
  [ -n "$project" ] || return 0
  docker ps --all --filter "label=com.docker.compose.project=$project" \
    --format '{{.ID}} {{.Label "com.docker.compose.service"}}' |
    while read -r id service; do
      case "$known" in
        *" $service "*) ;;
        *) log "removing $service, no longer in the compose file"; docker rm -f "$id" >/dev/null ;;
      esac
    done
}

apk add --no-cache git >/dev/null || { log "cannot install git"; exit 1; }
# The checkout belongs to the host user
git config --global --add safe.directory '*'

last=""
failed=""
# Rounds to wait before a failed version is tried again
retry_rounds=${DEPLOY_RETRY_ROUNDS:-10}
skipped=0

while true; do
  git -C .. fetch --quiet origin main && git -C .. reset --quiet --hard origin/main \
    || log "git update failed"

  # In the order compose starts them, so dependencies are updated first
  services=$(docker compose config --services | grep -vx deployer)
  # shellcheck disable=SC2086
  if docker compose pull --quiet $services; then
    images=$(docker compose config --images | sort -u)
    # shellcheck disable=SC2086
    current="$(git -C .. rev-parse HEAD) $(docker image inspect --format '{{.Id}}' $images | tr '\n' ' ')"
    # A version that failed is tried again only after retry_rounds rounds, or as soon as something changes
    if [ "$current" = "$failed" ] && [ "$skipped" -lt "$retry_rounds" ]; then
      skipped=$((skipped + 1))
    elif [ "$current" != "$last" ]; then
      skipped=0
      log "deploying $(git -C .. rev-parse --short HEAD)"
      result=ok
      for service in $services; do
        update "$service" || result=failed
      done
      remove_orphans "$services"
      if [ "$result" = ok ]; then
        last=$current
        failed=""
        docker image prune -f >/dev/null
        log "up to date"
      else
        failed=$current
        log "deploy failed, trying again in $retry_rounds rounds or on the next change"
      fi
    fi
  else
    log "image pull failed, retrying next round"
  fi

  sleep "$interval"
done
