#!/bin/sh
# Copies what the service auth kept in the database cvkeeper_auth into cvkeeper_api, where api looks for it since both
# are one service. Once per stack, right after the first deploy of an api with the table "Account"; the container of auth
# must be gone. All or nothing: a failure changes nothing, and the old database is only read.
#
#   deploy/move-accounts.sh
#
# PSQL_IN runs a command where Postgres is; the default is the stack of this folder.
set -eu
cd "$(dirname "$0")"

run=${PSQL_IN:-docker compose exec -T postgres}
old=${OLD_DATABASE:-cvkeeper_auth}
new=${NEW_DATABASE:-cvkeeper_api}
# "User" of the old database is "Account" of the new one
tables="User Company CompanyInvitation UnconfirmedAccounts RefreshToken EmailCode AccountDeletion AccountPlan
AccountPlansOrder PlanInvitation PlanInvitationUse PlanRequest BusinessRequest Feedback"

fail() { echo "Not moved: $*" >&2; exit 1; }
# shellcheck disable=SC2016,SC2086
query() { $run sh -c 'psql -U "$POSTGRES_USER" -d "$1" -Atc "$2"' sh "$1" "$2" </dev/null; }
name_in_new() { [ "$1" = User ] && echo Account || echo "$1"; }

if [ -z "${PSQL_IN:-}" ]; then
  # Not `ps auth`: the compose file no longer knows the service
  services=$(docker compose ps --all --format '{{.Service}}')
  ! echo "$services" | grep -qx auth || fail "the container of auth is still there"
fi
known=$(query "$old" "SELECT count(*) FROM pg_tables WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'")
[ "$known" = "$(echo $tables | wc -w | tr -d ' ')" ] || fail "$old has $known tables, not those this script knows"
for table in $tables; do
  rows=$(query "$new" "SELECT count(*) FROM \"$(name_in_new "$table")\"")
  # Somebody signed up between the deploy and this: look at the rows before deleting them
  [ "$rows" = 0 ] || fail "\"$(name_in_new "$table")\" of $new has $rows rows already"
done

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
umask 077
# shellcheck disable=SC2016,SC2086
$run sh -c 'pg_dump -U "$POSTGRES_USER" -d "$1" --data-only --no-owner --exclude-table=_prisma_migrations' sh "$old" \
  </dev/null >"$work/old.sql"
# Only the line that starts the copy: a text of a user may hold the same words, but not at the start of a line with FROM stdin
sed 's/^COPY public\."User" (\(.*\)) FROM stdin;$/COPY public."Account" (\1) FROM stdin;/' "$work/old.sql" >"$work/new.sql"
# shellcheck disable=SC2016,SC2086
$run sh -c 'psql -q -1 -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$1"' sh "$new" <"$work/new.sql" >/dev/null

for table in $tables; do
  target=$(name_in_new "$table")
  before=$(query "$old" "SELECT count(*), md5(coalesce(string_agg(row, '|' ORDER BY row), '')) FROM (SELECT to_jsonb(t)::text AS row FROM \"$table\" t) AS rows")
  after=$(query "$new" "SELECT count(*), md5(coalesce(string_agg(row, '|' ORDER BY row), '')) FROM (SELECT to_jsonb(t)::text AS row FROM \"$target\" t) AS rows")
  # The api works while this runs: only the rows it keeps up to date by itself may differ
  if [ "$before" = "$after" ]; then echo "$target: ${after%%|*} rows, the same"
  else echo "$target: ${before%%|*} rows before, ${after%%|*} now, NOT the same: compare them"; fi
done
strangers=$(query "$new" 'SELECT count(*) FROM "User" u WHERE u."deletedAt" IS NULL AND NOT EXISTS (SELECT FROM "Account" a WHERE a.id = u.id)')
echo "Users without an account: $strangers"
