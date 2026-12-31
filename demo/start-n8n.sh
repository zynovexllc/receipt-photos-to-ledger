#!/bin/sh
# Runs inside the n8n container: import, set up the sheet once, start.
set -e
# n8n creates its database and encryption key on the first start, and the import needs both.
n8n start > /tmp/first-start.txt 2>&1 &
first=$!
tries=0
until wget -q -O /dev/null http://localhost:5678/healthz/readiness 2>/dev/null; do
  tries=$((tries + 1))
  if [ "$tries" -gt 90 ] || ! kill -0 "$first"; then cat /tmp/first-start.txt; exit 1; fi
  sleep 2
done
kill "$first"
wait "$first" || true

n8n import:credentials --input=/shared/credentials.json
n8n import:workflow --separate --input=/shared/workflows
for file in /shared/workflows/*.json; do
  n8n publish:workflow --id="$(basename "$file" .json)"
done
# The same step a new user does by hand: "Set up or refresh the sheet".
n8n execute --id=receiptPhotosToLedger > /tmp/setup.txt || { cat /tmp/setup.txt; exit 1; }
wget -q -O /dev/null http://google-sheets:8080/__keep
exec n8n start
