# The offsite service of deploy/docker-compose.yml: encrypts the database dumps and copies them to S3 storage.
FROM alpine:3.23
RUN apk add --no-cache age ca-certificates curl rclone
COPY offsite.sh /usr/local/bin/offsite
USER nobody
ENV HOME=/tmp
CMD ["offsite", "run"]
