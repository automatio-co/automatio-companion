#!/usr/bin/env bash
# Builds the module, starts the real Companion in Docker with it and works through it. automatio.ai is replaced by stand-in.mjs.
set -euo pipefail
cd "$(dirname "$0")/.."
work=/tmp/e2e
mkdir -p "$work/modules" pictures
corepack enable
yarn install --immutable | tail -1
yarn package | tail -2
cp -r pkg/automatio-agent "$work/modules/"
sed -i 's#https://automatio\.ai\([`"]\)#http://127.0.0.1:8765\1#g; s#https://automatio\.ai/api#http://127.0.0.1:8765/api#g' "$work/modules/automatio-agent/main.js"
grep -q '127.0.0.1:8765' "$work/modules/automatio-agent/main.js"
node e2e/stand-in.mjs >"$work/stand-in.log" 2>&1 &
docker run -d --name companion --network host -v "$work/modules:/mods" ghcr.io/bitfocus/companion/companion:latest --extra-module-path /mods
timeout 90 bash -c 'until curl -fs http://127.0.0.1:8000/ >/dev/null; do sleep 2; done'
sleep 5
npm install --silent --prefix "$work" playwright@1
npx --prefix "$work" playwright install chromium | tail -1
cp e2e/drive.mjs "$work/drive.mjs"
node "$work/drive.mjs"
