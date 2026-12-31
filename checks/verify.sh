#!/usr/bin/env bash
# Run from the repository root in a disposable checkout with default ports.
set -euo pipefail

run() {
  printf '$'
  printf ' %q' "$@"
  echo
  "$@"
}
ready() {
  curl -fsS --retry 30 --retry-all-errors --retry-delay 2 http://localhost:8080/api/courses >/dev/null
}

docker compose config --format json | jq -e '
  .services.api.ports == null and .services.mongo.ports == null and
  (.services.nginx.ports | length)==1 and .services.nginx.ports[0].target==80' >/dev/null
ready
run docker compose ps
run docker compose exec -T api node seed.js
run docker compose exec -T api node seed.js
source checks/api.sh
run docker compose down
run docker compose up -d
ready
request 200 GET tasks/$task
jq -e --arg id "$task" '.id==$id and .title=="Check persistence" and .status=="doing"' <<< "$body" >/dev/null
echo "The named volume kept the same task. docker compose down -v would also have removed that volume and its data."
run python3 checks/refresh.py "$base/courses/$course"
run docker compose stop api
echo '$ curl -sS -o /dev/null -w "%{http_code}" http://localhost:8080/api/tasks'
code=$(curl -sS -o /dev/null -w '%{http_code}' "$base/api/tasks")
echo "$code"
run docker compose start api
ready
case "$code" in
  502) echo 'nginx was running but could not connect to the stopped API upstream.' ;;
  504) echo 'nginx timed out waiting for the unavailable API upstream.' ;;
  *) echo 'Unexpected upstream status'; exit 1 ;;
esac

log=$(mktemp)
if run docker compose exec -T mongo mongosh --quiet study_bonus --eval 'db.tasks.countDocuments({})' >"$log" 2>&1; then
  echo 'Anonymous database access unexpectedly succeeded'
  exit 1
fi
cat "$log"
grep -Eiq 'not authorized|authentication|unauthorized' "$log"
rm "$log"
run docker compose exec -T mongo sh -c 'mongosh --quiet study_bonus --authenticationDatabase admin -u "$MONGO_INITDB_ROOT_USERNAME" -p "$MONGO_INITDB_ROOT_PASSWORD" --eval "db.tasks.countDocuments({})"'
request 204 DELETE tasks/$task
