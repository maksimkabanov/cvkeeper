#!/bin/sh
# Releases a commit of main: moves the branch `production` to it (deploy/README.md, Releases). The workflow promote.yml
# runs it; it also works in a full clone of someone who may push that branch.
#
#   deploy/promote.sh [commit]     the latest commit of main without one
#
# The branch only ever moves forward, along main, and only to a commit whose images CI has pushed.
set -eu

fail() { echo "Not promoted: $*" >&2; exit 1; }

commit=${1:-origin/main}
case "$commit" in
  origin/main) ;;
  *[!0-9a-f]* | ?????? | ????? | ???? | ??? | ?? | ?) fail "'$commit' is not a commit id" ;;
esac

git fetch --quiet origin main
target=$(git rev-parse --verify --quiet "$commit^{commit}") || fail "there is no commit $commit"
git merge-base --is-ancestor "$target" origin/main || fail "$commit is not on main"

current=$(git ls-remote origin refs/heads/production | cut -f1)
if [ "$current" = "$target" ]; then
  echo "production is already at $target"
  exit 0
fi
if [ -n "$current" ]; then
  git merge-base --is-ancestor "$current" "$target" \
    || fail "production is at $current, which is not before $commit; to go back, set IMAGE_TAG (deploy/README.md)"
fi

# The images the commit's own compose file takes from CI
images=$(git show "$target:deploy/docker-compose.yml" | sed -n 's/^ *image: \(ghcr\.io\/[^:]*\):\${IMAGE_TAG.*/\1/p' | sort -u)
[ -n "$images" ] || fail "found no images in the compose file of $commit"
missing=""
for image in $images; do
  docker manifest inspect "$image:sha-$target" >/dev/null 2>&1 || missing="$missing $image"
done
[ -z "$missing" ] || fail "CI has not pushed these images of $commit:$missing"

git push --quiet origin "$target:refs/heads/production"
echo "production is now at $target"
[ -z "$current" ] || git log --oneline "$current..$target"
