#!/bin/sh
# Runs the whole demo on real n8n with local stand-ins. Needs Docker, nothing else. No accounts, no keys.
# Usage: sh demo.sh      Ends with PASSED or NOT PASSED, and writes reports/demo-report.md
cd "$(dirname "$0")" || exit 1
DEMO_USER="$(id -u):$(id -g)"; export DEMO_USER
demo() { docker compose -f demo/compose.yml "$@"; }
mkdir -p reports
rm -f reports/demo-report.md
demo down --volumes --remove-orphans >/dev/null 2>&1
echo "Starting n8n and the local stand-ins. The first time, this downloads about 0.4 GB ..."
demo run --rm check
result=$?
if [ ! -f reports/demo-report.md ]; then
  demo logs --tail 40
  echo "NOT PASSED: the demo stopped before the checks were finished. See the messages above."
  [ "$result" -ne 0 ] || result=1
fi
demo down --volumes --remove-orphans >/dev/null 2>&1
exit "$result"
