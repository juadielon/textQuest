#!/bin/sh
set -eu

case "${1:-}" in
  dev | dev:solution) script=$1 ;;
  *) printf '%s\n' 'Choose dev or dev:solution for the Docker runner.' >&2; exit 2 ;;
esac

if ! command -v docker >/dev/null 2>&1; then
  printf '%s\n' 'Docker is required to run textQuest.' >&2
  exit 127
fi

if ! docker compose version >/dev/null 2>&1; then
  printf '%s\n' 'Docker Compose is required to run textQuest.' >&2
  exit 127
fi

exec docker compose run --rm --service-ports app \
  sh -c 'npm ci && exec npm run "$1"' dev-docker "$script"
