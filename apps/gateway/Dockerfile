FROM nginx:alpine

RUN rm /etc/nginx/conf.d/default.conf
COPY nginx.conf /etc/nginx/nginx.conf
COPY staging /usr/share/nginx/staging
COPY --chmod=755 mark-staging.sh /docker-entrypoint.d/50-mark-staging.sh

EXPOSE 80