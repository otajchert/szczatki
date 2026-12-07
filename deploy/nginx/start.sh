#!/bin/sh
set -e

if ! echo "$ADMIN_PATH" | grep -Eq '^[a-z0-9-]{8,}$'; then
    echo "ADMIN_PATH '$ADMIN_PATH' not allowed (a-z, 0-9, -, min 8 chars)"
    exit 1
fi

rm -rf /srv/admin
mkdir -p "/srv/admin/$ADMIN_PATH"
cp -r /opt/admin/. "/srv/admin/$ADMIN_PATH/"
sed -i "s#__ADMIN_PATH__#$ADMIN_PATH#" "/srv/admin/$ADMIN_PATH/index.html"

if [ "$SITE_INDEXING" = true ]; then
    ROBOTS_TAG=
    printf 'User-agent: *\nDisallow:\n' > /usr/share/nginx/html/public/robots.txt
else
    ROBOTS_TAG=noindex
    printf 'User-agent: *\nDisallow: /\n' > /usr/share/nginx/html/public/robots.txt
fi

MODE=http
if [ "$HTTPS_ENABLED" = true ]; then
    MODE=https
    CERT_DIR="/etc/letsencrypt/live/$SITE_DOMAIN"
    if [ ! -f "$CERT_DIR/fullchain.pem" ]; then
        # no real cert yet
        CERT_DIR=/etc/nginx/selfsigned
        mkdir -p "$CERT_DIR"
        openssl req -x509 -nodes -newkey rsa:2048 -days 365 -subj "/CN=$SITE_DOMAIN" \
            -addext "subjectAltName=DNS:$SITE_DOMAIN" \
            -keyout "$CERT_DIR/privkey.pem" -out "$CERT_DIR/fullchain.pem" 2> /dev/null
    fi
fi

PORT_SUFFIX=
if [ "$HTTPS_PORT" != 443 ]; then
    PORT_SUFFIX=":$HTTPS_PORT"
fi

export ROBOTS_TAG CERT_DIR PORT_SUFFIX
vars="\$ADMIN_PATH \$SITE_DOMAIN \$ROBOTS_TAG \$CERT_DIR \$PORT_SUFFIX"
envsubst "$vars" < /etc/nginx/site/site.conf.template > /etc/nginx/site/site.conf
envsubst "$vars" < "/etc/nginx/site/$MODE.conf.template" > /etc/nginx/conf.d/default.conf

if [ "$MODE" = https ]; then
    # picks up certs renewed by certbot
    (while :; do sleep 12h; nginx -s reload; done) &
fi
