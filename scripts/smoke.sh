#!/usr/bin/env bash
# 冒烟测试：默认打 http://localhost:8080，可用 BASE_URL 覆盖。
set -euo pipefail

BASE_URL="${BASE_URL:-http://localhost:8080}"

say() { printf '\n== %s\n' "$1"; }

say "health"
curl -fsS "$BASE_URL/api/health"

say "plugins"
curl -fsS "$BASE_URL/api/plugins"

say "create text share"
created=$(curl -fsS -X POST "$BASE_URL/api/p/share/shares" \
  -H 'Content-Type: application/json' \
  -d '{"content":"package main\n\nfunc main() { println(\"hello\") }","kind":"code","lang":"go","ttl":3600}')
echo "$created"

id=$(printf '%s' "$created" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>console.log(JSON.parse(s).id))')
token=$(printf '%s' "$created" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>console.log(JSON.parse(s).delete_token))')

say "metadata"
curl -fsS "$BASE_URL/api/p/share/shares/$id"

say "raw content"
curl -fsS "$BASE_URL/raw/$id"

say "range request"
curl -fsS -H 'Range: bytes=0-6' "$BASE_URL/raw/$id"

say "delete"
curl -fsS -X DELETE "$BASE_URL/api/p/share/shares/$id" -H "X-Delete-Token: $token"

printf '\n\nall good\n'
