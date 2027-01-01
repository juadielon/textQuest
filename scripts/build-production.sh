#!/bin/sh
set -eu

if [ -z "${VITE_RELEASE_COMMIT:-}" ]; then
  VITE_RELEASE_COMMIT="$(git log -1 --format=%H 2>/dev/null || printf unknown)"
fi
if [ -z "${VITE_RELEASE_DATE:-}" ]; then
  VITE_RELEASE_DATE="$(git log -1 --format=%cI 2>/dev/null || printf unknown)"
fi

export VITE_RELEASE_COMMIT VITE_RELEASE_DATE
exec docker compose build production
