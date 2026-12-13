FROM node:24-alpine AS public
WORKDIR /app
COPY frontend-public/package.json frontend-public/package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci
COPY frontend-public/ ./
RUN npm run build

FROM node:24-alpine AS admin
WORKDIR /app
COPY frontend-admin/package.json frontend-admin/package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci
COPY frontend-admin/ ./
RUN npm run build

FROM nginx:stable-alpine
# system fixes published since the base image was made
RUN apk upgrade --no-cache && apk add --no-cache openssl && rm /etc/nginx/conf.d/default.conf
COPY --from=public /app/dist /usr/share/nginx/html/public
COPY --from=admin /app/dist /opt/admin
COPY deploy/nginx/00-common.conf /etc/nginx/conf.d/
COPY deploy/nginx/site/ /etc/nginx/site/
COPY deploy/nginx/start.sh /docker-entrypoint.d/40-site.sh
RUN chmod +x /docker-entrypoint.d/40-site.sh
