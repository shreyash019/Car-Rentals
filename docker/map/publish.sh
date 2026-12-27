#!/bin/sh
# Puts a new map next to the old one, then points style.json to it. If a step fails, the old map stays.
set -eu

FOREVER="Cache-Control=public, max-age=31536000, immutable"
SMALLEST_MAP=10000000
KEEP=2

size=$(wc -c < /work/map.pmtiles)
if [ "$size" -lt "$SMALLEST_MAP" ]; then
  echo "The new map is only $size bytes, so something is missing. Nothing was changed." >&2
  exit 1
fi

until mc alias set local http://storage:9000 minioadmin minioadmin > /dev/null 2>&1; do sleep 1; done
mc mb --ignore-existing local/maps
mc anonymous set download local/maps

# A new name each time: browsers may keep a map file for a year.
map="delhi-ncr-$(date -u +%Y%m%d-%H%M%S).pmtiles"
mc cp --quiet --attr "$FOREVER" /work/map.pmtiles "local/maps/$map"
mc mirror --quiet --overwrite /work/assets/fonts local/maps/fonts
mc mirror --quiet --overwrite /work/assets/sprites local/maps/sprites

# Last step: from here on, the app uses the new map.
style=$(cat /work/assets/style.json)
printf '%s' "${style%%MAP_FILE*}$map${style#*MAP_FILE}" > /tmp/style.json
mc cp --quiet --attr "Cache-Control=no-cache" /tmp/style.json local/maps/style.json

# People with an open page still read the map before this one.
mc find local/maps --name "delhi-ncr-*.pmtiles" | sort -r | tail -n +$((KEEP + 1)) | while read -r old; do
  mc rm "$old"
done
echo "Published $map"
