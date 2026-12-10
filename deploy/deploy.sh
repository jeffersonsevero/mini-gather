#!/usr/bin/env bash
# Builds and restarts Mini-Gather on the server. Run as the `minigather` user from /srv/mini-gather.
set -euo pipefail
cd "$(dirname "$0")/.."

git pull --ff-only
cargo build --release
# VITE_REVERB_* are baked into the bundle here, so the production .env must already be in place.
npm ci
npm run build
./target/release/mini-gather migrate --force
sudo systemctl restart mini-gather mini-gather-reverb

echo "Deployed $(git rev-parse --short HEAD)."
