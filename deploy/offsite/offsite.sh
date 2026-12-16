#!/bin/sh
# Copies the newest database dumps to S3 storage, encrypted (deploy/README.md, Off-site backups).
#
#   offsite run           a round every OFFSITE_INTERVAL seconds, for ever (the container's command)
#   offsite once          one round; fails if the newest dumps are not stored off site afterwards
#   offsite latest <db>   the name of the newest daily copy of a database
#   offsite cat <name>    an encrypted copy on stdout
#
# The dumps are encrypted to a public key; the private key is not on the server, so nothing here can read them back.
# A copy is never overwritten or deleted: the bucket's lifecycle rules remove old ones.
#
# After a round that found everything in place it calls OFFSITE_PING_URL. The monitor behind it raises the alarm when
# the calls stop, whatever the reason: no dump, no upload, or the whole server down.
set -eu

databases=${OFFSITE_DATABASES:-cvkeeper_api cvkeeper_auth}
dumps=${OFFSITE_DUMPS:-/backups/daily}
# Dumps are made once a day; an older one means that the backup service failed
max_age_minutes=${OFFSITE_MAX_AGE_MINUTES:-1560}
interval=${OFFSITE_INTERVAL:-3600}
# Touched after every round, for the container's healthcheck
alive=${OFFSITE_ALIVE_FILE:-/tmp/offsite-alive}
bucket="offsite:${OFFSITE_S3_BUCKET:-}"

# The rclone remote "offsite", configured by environment so that no secret is written to a file
export RCLONE_CONFIG_OFFSITE_TYPE=s3
export RCLONE_CONFIG_OFFSITE_PROVIDER="${OFFSITE_S3_PROVIDER:-Cloudflare}"
export RCLONE_CONFIG_OFFSITE_ENDPOINT="${OFFSITE_S3_ENDPOINT:-}"
export RCLONE_CONFIG_OFFSITE_ACCESS_KEY_ID="${OFFSITE_S3_ACCESS_KEY_ID:-}"
export RCLONE_CONFIG_OFFSITE_SECRET_ACCESS_KEY="${OFFSITE_S3_SECRET_ACCESS_KEY:-}"
# The token may not create buckets, nor look whether one exists
export RCLONE_CONFIG_OFFSITE_NO_CHECK_BUCKET=true
# Everything is in the environment; without this rclone notes a missing config file on every call
export RCLONE_CONFIG=/dev/null

log() { echo "$(date -u '+%Y-%m-%dT%H:%M:%SZ') offsite: $*" >&2; }

# Names of the required settings that are empty
missing_settings() {
  for name in OFFSITE_S3_ENDPOINT OFFSITE_S3_BUCKET OFFSITE_S3_ACCESS_KEY_ID OFFSITE_S3_SECRET_ACCESS_KEY \
    OFFSITE_AGE_RECIPIENT; do
    eval "value=\${$name:-}"
    [ -n "$value" ] || echo "$name"
  done
}

# The newest dump of a database, if it is recent. Names end in the date, so the last one is the newest. The backup
# service links a dump into daily/ only when it is finished; the "latest" links are skipped.
fresh_dump() {
  find "$dumps" -maxdepth 1 -type f -name "$1-[0-9]*.sql.gz" -mmin "-$max_age_minutes" | sort | tail -n 1
}

# Whether a dump was written to its end
finished() {
  gzip -t "$1" 2>/dev/null && gzip -dc "$1" | tail -n 20 | grep -q 'PostgreSQL database dump complete'
}

# upload <dump> <name>: encrypts a dump and stores it, unless the bucket already has it
upload() {
  if echo "$stored" | grep -Fqx "$2"; then return 0; fi
  encrypted=$(mktemp)
  if age --encrypt --recipient "$OFFSITE_AGE_RECIPIENT" --output "$encrypted" "$1" &&
    rclone copyto "$encrypted" "$bucket/$2"; then
    log "stored $2"
    rm -f "$encrypted"
    return 0
  fi
  rm -f "$encrypted"
  log "could not store $2"
  return 1
}

round() {
  stored=$(rclone lsf --recursive --files-only "$bucket") || { log "cannot list the bucket"; return 1; }

  result=0
  for database in $databases; do
    dump=$(fresh_dump "$database")
    if [ -z "$dump" ]; then
      log "no recent dump of $database in $dumps"
      result=1
      continue
    fi
    if ! finished "$dump"; then
      log "$dump is damaged or incomplete"
      result=1
      continue
    fi
    # cvkeeper_api-20261216.sql.gz; the first copy of a month is also kept as cvkeeper_api-202612
    file=$(basename "$dump")
    day=${file#"$database"-}
    day=${day%.sql.gz}
    upload "$dump" "daily/$file.age" || result=1
    upload "$dump" "monthly/$database-${day%??}.sql.gz.age" || result=1
  done
  [ "$result" = 0 ] || return 1

  if [ -n "${OFFSITE_PING_URL:-}" ]; then
    curl -fsS --max-time 10 --retry 3 -o /dev/null "$OFFSITE_PING_URL" || log "could not reach the monitor"
  fi
}

require_settings() {
  missing=$(missing_settings)
  [ -z "$missing" ] && return 0
  # shellcheck disable=SC2086
  log "not configured, missing:" $missing
  return 1
}

case "${1:-}" in
  run)
    trap 'exit 0' TERM INT
    while true; do
      # Without settings the service only says so: the rest of the stack does not need it
      if require_settings; then round || log "this round failed, trying again in ${interval}s"; fi
      touch "$alive"
      # In the background, so that a stop signal is handled at once
      sleep "$interval" &
      wait $!
    done
    ;;
  once)
    require_settings
    round
    ;;
  latest)
    require_settings
    rclone lsf --files-only "$bucket/daily" | grep "^${2:?database}-[0-9]" | sort | tail -n 1 | sed 's|^|daily/|'
    ;;
  cat)
    require_settings
    rclone cat "$bucket/${2:?name}"
    ;;
  *)
    echo "usage: offsite run | once | latest <database> | cat <name>" >&2
    exit 2
    ;;
esac
