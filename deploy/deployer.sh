#!/bin/sh
# Entry point of the deployer service (deploy/docker-compose.yml). Every DEPLOY_INTERVAL seconds it
# moves this checkout to the latest commit of the branch it follows (DEPLOY_BRANCH in .env, `production` without it), pulls the
# images and updates every service whose image or configuration changed, by a commit or by an edit of .env. It leaves
# itself out: after a change to the deployer service run `docker compose up -d --no-deps deployer` by hand. A change to
# this script takes effect on its own: the deployer restarts it once the checkout has the new version.
#
# The checkout moves to a commit only once CI has pushed that commit's images (`sha-<commit>`), and the
# services run exactly those images, so the compose file and the images always come from the same commit.
# IMAGE_TAG in .env (a rollback) overrides that: the checkout then follows the branch right away.
#
# A service is updated without downtime (a rolling update): a container of the new version starts next to the
# old one, and only once it is healthy does the old one stop. The gateway and the tunnel find both through
# Docker's DNS in the meantime (apps/gateway/nginx.conf). Services that must not run twice (STOP_FIRST) are
# stopped first and recreated, as `docker compose up` does.
#
# A commit whose compose file requires a variable that .env lacks is not deployed: the checkout and the services stay as
# they are, and the missing names are logged and reported as a failed deploy until .env has them.
#
# With GITHUB_DEPLOY_TOKEN in .env every deploy also shows in the Deployments of the GitHub repository.
set -u

log() { echo "$(date -u '+%Y-%m-%dT%H:%M:%SZ') deployer: $*"; }

interval=${DEPLOY_INTERVAL:-60}
# How long a new container may take to become healthy (auth and api migrate first)
health_timeout=${DEPLOY_HEALTH_TIMEOUT:-180}
# Wait before the old container stops: longer than the gateway caches a name (resolver valid=5s)
drain=${DEPLOY_DRAIN_SECONDS:-10}
# A database, its backup jobs and the mail server with its queue must never run twice
stop_first=${DEPLOY_STOP_FIRST:-postgres backup offsite mail}
# How long the images of earlier commits are kept after CI built them
image_age=${DEPLOY_IMAGE_AGE:-168h}
# The same once this much of the disk is used, in percent: before api warns about it (apps/api/src/health/disk-space.ts)
disk_short_at=${DEPLOY_DISK_SHORT_AT:-75}
short_image_age=${DEPLOY_SHORT_IMAGE_AGE:-24h}
# From here on a pull that fails is taken to fail for want of space
disk_full_at=${DEPLOY_DISK_FULL_AT:-95}

# Reports to GitHub (deploy/README.md, Deploy status). GitHub being away must never hold up a deploy: a failed call is
# only logged. The token is read from .env here, so adding it needs no recreated deployer.
# The commit last reported and the number GitHub gave its deployment
reported=""
deployment=""
# Whether the current round has changed anything yet
reporting=""

# The value of a variable in .env
from_env_file() {
  sed -n "s/^$1=//p" .env 2>/dev/null | tail -n 1 | tr -d "\"' \r"
}

# What tells one stack from another (staging, production). Read from .env every round, so a change needs no restart.
read_settings() {
  branch=$(from_env_file DEPLOY_BRANCH)
  branch=${branch:-production}
  environment=$(from_env_file DEPLOY_ENVIRONMENT)
  environment=${environment:-production}
  site_url=$(from_env_file DEPLOY_SITE_URL)
  site_url=${site_url:-https://cvkeeper.maxkab.com}
}

# The GitHub repository of this checkout, as owner/name
repository() {
  git -C .. remote get-url origin | sed -e 's|^.*github\.com[:/]||' -e 's|\.git$||'
}

# POSTs a JSON body to the repository's deployments API and prints the answer
github() {
  token=$(from_env_file GITHUB_DEPLOY_TOKEN)
  wget -q -T 10 -O - \
    --header "Authorization: Bearer $token" \
    --header "Accept: application/vnd.github+json" \
    --header "Content-Type: application/json" \
    --post-data "$2" "https://api.github.com/repos/$(repository)/deployments$1"
}

# The commit whose images run: the checkout's, unless .env pins another one
deployed_commit() {
  tag=$(from_env_file IMAGE_TAG)
  case "$tag" in
    sha-*) echo "${tag#sha-}" ;;
    *) git -C .. rev-parse HEAD ;;
  esac
}

# Sets the state of the current deployment: in_progress, success or failure
report() {
  [ -n "$deployment" ] || return 0
  github "/$deployment/statuses" \
    "{\"state\":\"$1\",\"description\":\"$2\",\"environment_url\":\"$site_url\"}" >/dev/null \
    || log "could not report $1 to GitHub"
}

# Makes a commit the one that `report` is about. Another try of the same commit continues its deployment.
create_deployment() {
  [ "$1" != "$reported" ] || [ -z "$deployment" ] || return 0
  reported=$1
  # required_contexts: CI has passed, or there would be no images. production_environment: GitHub marks the previous
  # deployment inactive only in an environment that is not flagged as production.
  deployment=$(github "" "{\"ref\":\"$1\",\"environment\":\"$environment\",\"auto_merge\":false,\"required_contexts\":[],\"production_environment\":false}" |
    sed -n 's|.*/deployments/\([0-9][0-9]*\)/statuses.*|\1|p' | head -n 1)
  [ -n "$deployment" ] || { log "could not report the deploy to GitHub"; return 1; }
}

# Called before the first change of a round, so a round that changes nothing (a restarted deployer) reports nothing.
report_start() {
  [ -z "$reporting" ] || return 0
  reporting=yes
  [ -n "$(from_env_file GITHUB_DEPLOY_TOKEN)" ] || { deployment=""; return 0; }
  create_deployment "$(deployed_commit)" || return 0
  report in_progress "Updating the services"
}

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
    [ -n "$old" ] || report_start
    docker compose up -d --no-deps "$service" >/dev/null 2>&1 \
      || { report_start; log "$service: compose up failed"; return 1; }
    return 0
  fi
  report_start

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

# The compose project that the files and .env give
project_name() {
  docker compose config | sed -n 's/^name: //p'
}

# Removes containers of services the compose file no longer has (what `docker compose up --remove-orphans` does)
remove_orphans() {
  # One line, space-separated: `case` below matches " name " in it
  known=" deployer $(echo "$1" | tr '\n' ' ') "
  project=$(project_name)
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

# Whether at least $1 percent of the disk is used. The root of this container is on the disk of Docker, where the images are.
disk_used() {
  used=$(df -P / | awk 'NR == 2 { sub("%", "", $5); print $5 }')
  [ "${used:-0}" -ge "$1" ]
}

# Removes the images of earlier commits. Each has a tag of its own (sha-<commit>), so to Docker none of them is dangling
# and they would fill the disk. Only ours, by the label CI gives them, which no container uses, of this stack or another.
# Those of the last days stay for a quick rollback, fewer when the disk is short; an older one is pulled again.
remove_old_images() {
  age=$image_age
  if disk_used "$disk_short_at"; then
    age=$short_image_age
    log "${used}% of the disk is used, keeping unused images for $age only"
  fi
  docker image prune -f >/dev/null
  docker image prune -af --filter "label=org.opencontainers.image.source=https://github.com/$(repository)" \
    --filter "until=$age" >/dev/null || log "could not remove old images"
}

# Whether .env pins the images to a tag (a rollback, see deploy/README.md)
pinned() {
  grep -q '^IMAGE_TAG=..*' .env 2>/dev/null
}

# The variables a commit's compose file requires (`${NAME:?...}`) and .env does not set
missing_variables() {
  git -C .. show "$1:deploy/docker-compose.yml" | grep -o '\${[A-Z0-9_]*:?' | tr -d '${:?' | sort -u |
    while read -r name; do
      [ -n "$(from_env_file "$name")" ] || echo "$name"
    done
}

# The optional ones (`${NAME:-}`) that .env does not even name. An empty line there says that it is meant to be off.
unknown_variables() {
  grep -o '\${[A-Z0-9_]*:-}' docker-compose.yml | tr -d '${:}-' | sort -u |
    while read -r name; do
      grep -q "^$name=" .env || echo "$name"
    done
}

# Tells once which variables keep a commit from being deployed
reported_missing=""
report_missing() {
  # shellcheck disable=SC2086
  names=$(echo $2)
  [ "$1 $names" != "$reported_missing" ] || return 0
  reported_missing="$1 $names"
  log "not deploying $(git -C .. rev-parse --short "$1"), deploy/.env lacks: $names"
  [ -n "$(from_env_file GITHUB_DEPLOY_TOKEN)" ] || return 0
  # GitHub takes at most 140 characters
  create_deployment "$1" && report failure "$(echo "deploy/.env lacks: $names" | cut -c1-140)"
}

# The images of a commit's compose file that CI builds (tagged sha-<commit>) and GHCR does not have yet
missing_images() {
  images=$(git -C .. show "$1:deploy/docker-compose.yml" |
    IMAGE_TAG="sha-$1" docker compose --project-directory . -f - config --images) \
    || { echo "(its compose file is not valid)"; return; }
  echo "$images" | grep ":sha-$1\$" |
    while read -r image; do
      docker manifest inspect "$image" >/dev/null 2>&1 || echo "$image"
    done
}

# Moves the checkout to the latest commit of its branch, unless CI has not pushed the images of that commit yet
waiting_for=""
follow_branch() {
  git -C .. fetch --quiet origin "$branch" || { log "git fetch failed"; return; }
  target=$(git -C .. rev-parse "origin/$branch")
  lacking=$(missing_variables "$target")
  if [ -n "$lacking" ]; then
    report_missing "$target" "$lacking"
    return
  fi
  reported_missing=""
  if [ "$target" != "$(git -C .. rev-parse HEAD)" ] && ! pinned; then
    missing=$(missing_images "$target")
    if [ -n "$missing" ]; then
      # shellcheck disable=SC2086
      [ "$target" = "$waiting_for" ] \
        || log "waiting for the images of $(git -C .. rev-parse --short "$target"):" $missing
      waiting_for=$target
      return
    fi
  fi
  git -C .. reset --quiet --hard "$target" || log "git reset failed"
}

apk add --no-cache git >/dev/null || { log "cannot install git"; exit 1; }
# The checkout belongs to the host user
git config --global --add safe.directory '*'

# This script as it started; once the checkout has another version, the deployer restarts with it
script=$(cat "$0")

# The project this container belongs to. An .env that lost its COMPOSE_FILE would give the name of another stack, and the
# deployer of staging would then replace the containers of production.
own_project=$(docker inspect --format '{{index .Config.Labels "com.docker.compose.project"}}' "$(hostname)")
[ -n "$own_project" ] || log "cannot tell which project this deployer belongs to"
foreign=""

last=""
failed=""
# Rounds to wait before a failed version is tried again
retry_rounds=${DEPLOY_RETRY_ROUNDS:-10}
skipped=0
# Whether images were removed because a pull failed on a full disk
made_room=""

while true; do
  read_settings
  follow_branch
  if [ "$(cat "$0")" != "$script" ]; then
    log "deployer.sh changed, restarting it"
    exec sh "$0"
  fi
  # The images of the checked-out commit, unless .env pins a tag
  if pinned; then
    unset IMAGE_TAG
  else
    export IMAGE_TAG="sha-$(git -C .. rev-parse HEAD)"
  fi

  project=$(project_name)
  if [ -n "$own_project" ] && [ "$project" != "$own_project" ]; then
    [ "$project" = "$foreign" ] || log "not deploying: .env gives the project '$project', this deployer is of '$own_project'"
    foreign=$project
    sleep "$interval"
    continue
  fi
  foreign=""

  # In the order compose starts them, so dependencies are updated first
  services=$(docker compose config --services | grep -vx deployer)
  # shellcheck disable=SC2086
  if docker compose pull --quiet $services; then
    made_room=""
    images=$(docker compose config --images | sort -u)
    # shellcheck disable=SC2086
    current="$(git -C .. rev-parse HEAD) $(docker image inspect --format '{{.Id}}' $images | tr '\n' ' ')"
    # The configuration of every service with the values of .env filled in, so an edit of .env is a change too
    current="$current $(docker compose config --hash '*' | sort | tr '\n' ' ')"
    # A version that failed is tried again only after retry_rounds rounds, or as soon as something changes
    if [ "$current" = "$failed" ] && [ "$skipped" -lt "$retry_rounds" ]; then
      skipped=$((skipped + 1))
    elif [ "$current" != "$last" ]; then
      skipped=0
      log "deploying $(git -C .. rev-parse --short HEAD)"
      unknown=$(unknown_variables)
      # shellcheck disable=SC2086
      [ -z "$unknown" ] || log "optional variables that deploy/.env does not name:" $unknown
      reporting=""
      not_updated=""
      for service in $services; do
        update "$service" || not_updated="$not_updated $service"
      done
      remove_orphans "$services"
      if [ -z "$not_updated" ]; then
        [ -z "$reporting" ] || report success "All services are up to date"
        last=$current
        failed=""
        remove_old_images
        log "up to date"
      else
        failed=$current
        report failure "Not updated:$not_updated"
        log "deploy failed, trying again in $retry_rounds rounds or on the next change"
      fi
    fi
  else
    log "image pull failed, retrying next round"
    # A full disk would stop every later pull too. Once until a pull works, as this also removes what this one has got.
    if [ -z "$made_room" ] && disk_used "$disk_full_at"; then
      made_room=yes
      remove_old_images
    fi
  fi

  sleep "$interval"
done
