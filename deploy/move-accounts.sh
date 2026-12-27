#!/bin/sh
# Copies what the service auth kept in the database cvkeeper_auth into cvkeeper_api, where api looks for it since both
# are one service. Once per stack, BEFORE it deploys the first commit in which api has the accounts, so that api never
# answers from empty tables. Sign-in is away from the start of this until that deploy; everything else works on.
# The old database is only read. A failure empties the new tables again and starts auth.
#
#   deploy/move-accounts.sh <commit>    the one whose images are about to be deployed
#
# For a rehearsal PSQL_IN runs a command where Postgres is; no container is touched then, and the tables must be there.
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

copied=""
work=$(mktemp -d)
finish() {
  status=$?
  rm -rf "$work"
  [ "$status" != 0 ] || return 0
  # They were empty before, so this takes away nothing but the copies
  # shellcheck disable=SC2046
  [ -z "$copied" ] || query "$new" "TRUNCATE $(for table in $tables; do printf '"%s",' "$(name_in_new "$table")"; done | sed 's/,$//')" >/dev/null
  [ -n "${PSQL_IN:-}" ] || docker compose start auth
  echo "Nothing was moved. The deployer stays stopped: start it only after a move, or api answers from empty tables." >&2
}

if [ -z "${PSQL_IN:-}" ]; then
  commit=${1:?the full hash of the commit that is about to be deployed}
  IMAGE_TAG="sha-$commit" docker compose pull -q api
  docker compose stop deployer auth
  trap finish EXIT
  IMAGE_TAG="sha-$commit" docker compose run --rm --no-deps -T api node_modules/.bin/prisma migrate deploy </dev/null
else
  trap finish EXIT
fi
known=$(query "$old" "SELECT count(*) FROM pg_tables WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'")
[ "$known" = "$(echo $tables | wc -w | tr -d ' ')" ] || fail "$old has $known tables, not those this script knows"
for table in $tables; do
  rows=$(query "$new" "SELECT count(*) FROM \"$(name_in_new "$table")\"")
  # Moved already, or api with the accounts has run before this: look at the rows before deleting them
  [ "$rows" = 0 ] || fail "\"$(name_in_new "$table")\" of $new has $rows rows already"
done

umask 077
# shellcheck disable=SC2016,SC2086
$run sh -c 'pg_dump -U "$POSTGRES_USER" -d "$1" --data-only --no-owner --exclude-table=_prisma_migrations' sh "$old" \
  </dev/null >"$work/old.sql"
# Only the line that starts the copy: a text of a user may hold the same words, but not at the start of a line with FROM stdin
sed 's/^COPY public\."User" (\(.*\)) FROM stdin;$/COPY public."Account" (\1) FROM stdin;/' "$work/old.sql" >"$work/new.sql"
copied=yes
# shellcheck disable=SC2016,SC2086
$run sh -c 'psql -q -1 -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$1"' sh "$new" <"$work/new.sql" >/dev/null

for table in $tables; do
  target=$(name_in_new "$table")
  before=$(query "$old" "SELECT count(*), md5(coalesce(string_agg(row, '|' ORDER BY row), '')) FROM (SELECT to_jsonb(t)::text AS row FROM \"$table\" t) AS rows")
  after=$(query "$new" "SELECT count(*), md5(coalesce(string_agg(row, '|' ORDER BY row), '')) FROM (SELECT to_jsonb(t)::text AS row FROM \"$target\" t) AS rows")
  [ "$before" = "$after" ] || fail "$target has ${before%%|*} rows in $old and ${after%%|*} in $new, or others"
  echo "$target: ${after%%|*} rows, the same"
done
strangers=$(query "$new" 'SELECT count(*) FROM "User" u WHERE u."deletedAt" IS NULL AND NOT EXISTS (SELECT FROM "Account" a WHERE a.id = u.id)')
echo "Users without an account: $strangers"
if [ -z "${PSQL_IN:-}" ]; then
  docker compose start deployer
  echo "Moved. The deployer now rolls out the branch: watch it with docker compose logs -f deployer"
fi
