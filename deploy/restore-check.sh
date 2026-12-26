#!/bin/bash
# Proves that the off-site backups can be restored: downloads the newest copy of each database, decrypts it and
# restores it into a throwaway Postgres that lives in memory. Production is not touched.
#
#   deploy/restore-check.sh      asks for the private key (AGE-SECRET-KEY-...) and does not store it
set -eu
set -o pipefail

cd "$(dirname "$0")"

user=${POSTGRES_USER:-cvkeeper}
postgres="cvkeeper-restore-check-$$"
work=$(mktemp -d)

cleanup() {
  [ -t 0 ] && stty echo
  docker rm -f "$postgres" >/dev/null 2>&1 || true
  rm -rf "$work"
}
trap cleanup EXIT
trap 'exit 1' INT TERM

if [ -t 0 ]; then
  printf 'Private key: '
  stty -echo
fi
read -r key
if [ -t 0 ]; then
  stty echo
  echo
fi

docker run -d --name "$postgres" --network none --tmpfs /var/lib/postgresql/data \
  -e POSTGRES_USER="$user" -e POSTGRES_DB=postgres -e POSTGRES_HOST_AUTH_METHOD=trust postgres:16-alpine >/dev/null
# Over TCP: while the image sets the database up, Postgres listens only on the socket
tries=0
until docker exec "$postgres" pg_isready -q -h 127.0.0.1 -U "$user"; do
  tries=$((tries + 1))
  [ "$tries" -lt 60 ] || { echo "The throwaway Postgres did not start"; exit 1; }
  sleep 1
done

# The dumps name them as the owners
for role in cvkeeper_api cvkeeper_auth; do docker exec "$postgres" createuser -U "$user" "$role"; done

query() { docker exec "$postgres" psql -U "$user" -d "$1" -Atc "$2"; }

# restore <database> <table>...: restores its newest copy and prints the number of rows of the tables
restore() {
  database=$1
  shift
  name=$(docker compose exec -T offsite offsite latest "$database")
  [ -n "$name" ] || { echo "$database: no off-site copy"; exit 1; }
  docker compose exec -T offsite offsite cat "$name" >"$work/copy.age"

  docker exec "$postgres" createdb -U "$user" "$database"
  # The key goes through a pipe only: never into a file or a command line
  printf '%s\n' "$key" |
    IMAGE_TAG=main docker compose run --rm --no-deps -T -v "$work:/work:ro" offsite age --decrypt --identity - /work/copy.age |
    gzip -dc |
    docker exec -i "$postgres" psql -q -U "$user" -d "$database" -v ON_ERROR_STOP=1 >/dev/null

  echo "$database: restored $name"
  for table in "$@"; do
    echo "  $table: $(query "$database" "SELECT count(*) FROM \"$table\"") rows"
  done
}

restore cvkeeper_api User ProfileData ResumeLink
restore cvkeeper_auth User
echo "The off-site copies can be restored."
