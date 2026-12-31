#!/bin/sh
# Keep the offline libraries self-contained. Only copy the shared UI files.
set -eu
cd "$(dirname "$0")/.."
for repo in ../Courses ../Papers; do
  for asset in base.css site.js scenes.js mark.svg; do
    if [ "${1-}" = --check ]; then
      cmp "assets/$asset" "$repo/_assets/$asset"
    else
      cp "assets/$asset" "$repo/_assets/$asset"
    fi
  done
done
