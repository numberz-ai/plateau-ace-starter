#!/usr/bin/env bash
# Starts the API (http://localhost:5080), the QA helper (http://localhost:5090) and the web app (http://localhost:4200). Ctrl+C stops all three.
set -e
cd "$(dirname "$0")"
# Runs on .NET 10, or a newer .NET if 10 is not installed.
export DOTNET_ROLL_FORWARD=Major
# Stop anything left over on the three ports from an earlier run.
for p in 4200 5080 5090; do pids=$(lsof -ti tcp:$p 2>/dev/null || true); [ -n "$pids" ] && kill $pids 2>/dev/null; done; true
if [ ! -d src/Registration.Web/node_modules ]; then (cd src/Registration.Web && npm ci); fi
dotnet run --project src/Registration.Api &
API=$!
node tools/qa-server/server.mjs &
QA=$!
trap 'kill $API $QA 2>/dev/null' EXIT INT TERM
(cd src/Registration.Web && npm start)
