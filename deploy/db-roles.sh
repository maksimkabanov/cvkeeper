#!/bin/sh
# Gives api and auth roles of their own in the database of this stack (../db-roles.sql) and writes their passwords into
# .env, for which the deployer waits (README.md, Roles of the database). Safe to repeat and while the services run.
set -eu
cd "$(dirname "$0")"

# Without quotes, as compose reads it
from_env_file() { sed -n "s/^$1=//p" .env | tail -n 1 | tr -d "\"' \r"; }
API_DB_PASSWORD=$(from_env_file API_DB_PASSWORD)
AUTH_DB_PASSWORD=$(from_env_file AUTH_DB_PASSWORD)
new=""
[ -n "$API_DB_PASSWORD" ] || { API_DB_PASSWORD=$(openssl rand -hex 24); new="API_DB_PASSWORD=$API_DB_PASSWORD"; }
[ -n "$AUTH_DB_PASSWORD" ] || { AUTH_DB_PASSWORD=$(openssl rand -hex 24); new="$new
AUTH_DB_PASSWORD=$AUTH_DB_PASSWORD"; }
export API_DB_PASSWORD AUTH_DB_PASSWORD

# Over TCP: on its first start Postgres listens only on the socket until the databases are there
tries=0
until docker compose exec -T postgres pg_isready -q -h 127.0.0.1 </dev/null; do
  tries=$((tries + 1))
  [ "$tries" -lt 60 ] || { echo "Postgres does not answer"; exit 1; }
  sleep 1
done

docker compose exec -T -e API_DB_PASSWORD -e AUTH_DB_PASSWORD postgres \
  sh -c 'psql -q -U "$POSTGRES_USER" -d postgres' <../db-roles.sql

# Only now: with the passwords in .env the deployer starts services that sign in with them
[ -z "$new" ] || printf '\n# Roles of api and auth in the database (db-roles.sh)\n%s\n' "$new" >>.env
echo "api and auth have roles of their own in the database."
