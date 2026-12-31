#!/bin/sh
# Run by the entrypoint of the nginx image before nginx starts. All stacks run the same image: only a container with
# STAGING_MARK=true (deploy/docker-compose.staging.yml) gets the files that nginx.conf includes from /etc/nginx/mark.
set -eu
rm -rf /etc/nginx/mark
mkdir /etc/nginx/mark
if [ "${STAGING_MARK:-}" = true ]; then
  cp /usr/share/nginx/staging/*.conf /etc/nginx/mark/
fi
