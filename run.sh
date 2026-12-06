#!/usr/bin/env bash
# Starts the resort map: builds the frontend, then serves it and the API on one port.
# Run from the project root: ./run.sh [--map <path>] [--bookings <path>] [--port <number>]
set -euo pipefail

if [ ! -d node_modules ]; then
  npm install
fi

# npm needs "--" before options meant for the script; this wrapper adds it.
exec npm start -- "$@"
