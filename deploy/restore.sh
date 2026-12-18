#!/bin/bash
set -eo pipefail
export MSYS_NO_PATHCONV=1
cd "$(dirname "$0")/.."

if [ -z "$1" ]; then
  docker compose exec -T backup restic snapshots
  exit
fi

id=$(docker compose exec -T backup restic snapshots "$1" --json < /dev/null | grep -o '"short_id":"[0-9a-f]*"' | cut -d'"' -f4 || true)
if [ -z "$id" ]; then
  echo "No backup '$1'. ./deploy/restore.sh shows the list."
  exit 1
fi

echo "Backup $id will replace ALL texts and photos on the site."
read -r -p "Type yes to continue: " answer || true
if [ "$answer" != yes ]; then
  echo "Nothing changed."
  exit 1
fi

echo "1/5 Backup of the current state, just in case"
docker compose exec -T backup backup
echo "2/5 Stopping the backend"
docker compose stop backend
echo "3/5 Photos"
docker compose exec -T backup restic restore "$id:/data" --target /data --delete
echo "4/5 Database"
docker compose exec -T backup restic dump "$id" /tmp/db/szczatki.sql |
  docker compose exec -T mysql sh -c 'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" mysql -uroot'
echo "5/5 Starting the backend"
docker compose up -d --wait backend
echo "Done, backup $id is back."
