#!/bin/bash
# Schnelle Vorschau als Kontaktbogen: ./prev.sh [alle n Bilder] [von] [bis]
cd "$(dirname "$0")"
find "$PWD/frames" -name 'short-*.jpg' -delete
node render.mjs short --preview "${1:-15}" ${2:+--from $2} ${3:+--to $3} 2>&1 | grep -E "fehler|error|fertig"
OUT="${PREV_OUT:-$PWD/frames}"
ffmpeg -y -loglevel error -pattern_type glob -i 'frames/short-*.jpg' -vf "scale=240:426,tile=9x3:padding=4" "$OUT/sheet%d.jpg"
