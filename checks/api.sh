#!/usr/bin/env bash
set -euo pipefail
base=http://localhost:8080
request() {
  local expected=$1 method=$2 path=$3
  local args=(-sS -i -X "$method" "$base/api/$path")
  if [[ $# == 4 ]]; then
    args+=(-H 'Content-Type: application/json' --data "$4")
  fi
  printf '$ curl'
  printf ' %q' "${args[@]}"
  echo
  local response
  response=$(curl "${args[@]}" | tr -d '\r')
  local line=${response%%$'\n'*}
  body=${response#*$'\n\n'}
  if [[ $expected == 204 ]]; then body=''; fi
  printf '%s\n%s\n\n' "$line" "$body"
  [[ $line == *" $expected "* ]]
  if (( expected >= 400 )); then
    jq -e --argjson status "$expected" '
      keys == ["error"] and (.error |
      keys == ["details","message","status"] and .status == $status and
      (.message | type == "string") and (.details | type == "array"))' <<< "$body" >/dev/null
  fi
}

request 200 GET courses
course=$(jq -er '.[] | select(.code=="WEB101") | .id' <<< "$body")
missing=000000000000000000000000
request 400 POST tasks '{"title":'
request 400 GET tasks/bad-id
request 404 GET tasks/$missing
request 404 POST tasks "{\"title\":\"No course\",\"course\":\"$missing\"}"
request 400 POST courses '{"name":"X","code":"SHORT"}'
jq -e '.error.details[0].field=="name"' <<< "$body" >/dev/null
request 409 POST courses '{"name":"Duplicate","code":" web101 "}'
request 409 DELETE courses/$course
request 404 GET unknown
request 400 GET 'tasks?limit=51'
request 400 GET 'tasks?status=late'
request 400 GET 'tasks?course=bad'
request 200 GET 'tasks?status=done'
jq -e '.total>0 and all(.items[]; .status=="done")' <<< "$body" >/dev/null
request 200 GET "tasks?course=$course"
jq -e --arg id "$course" '.total>0 and all(.items[]; .course.id==$id)' <<< "$body" >/dev/null
request 200 GET 'tasks?page=2&limit=2'
jq -e '.page==2 and .limit==2 and (.items|length)==2' <<< "$body" >/dev/null
request 201 POST tasks "{\"title\":\"Check persistence\",\"course\":\"$course\"}"
task=$(jq -er '.id' <<< "$body")
jq -e '.status=="todo" and .course.code=="WEB101" and (has("_id")|not) and (has("__v")|not)' <<< "$body" >/dev/null
request 400 PATCH tasks/$task '{"status":"late"}'
request 200 PATCH tasks/$task '{"status":"doing"}'
