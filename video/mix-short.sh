#!/bin/bash
# Short fertigstellen: Blender-Finish + Körnung + Ton (Sprache, Musik, Geräusche) → Downloads/Raumplaner-Export
#   ./mix-short.sh            (erwartet out/finish/f0001.png …, audio/music.wav, audio/sfx.wav, vo/short/01..07.mp3)
#   ./mix-short.sh en         (englisch: out/finish-en/, audio/en/music.wav + sfx.wav, eine Sprachdatei audio/vo/vo-en.mp3 ab 0,3 s)
set -euo pipefail
cd "$(dirname "$0")"
LANG_=${1:-de}
DEST="$HOME/Downloads/Raumplaner-Export"; mkdir -p "$DEST"
if [ "$LANG_" = en ]; then
  VID=out/finish-en; AUD=audio/en; OUT="$DEST/raumplaner-short-en.mp4"
  IN=(-framerate 30 -i "$VID/f%04d.png" -i $AUD/music.wav -i $AUD/sfx.wav -i audio/vo/vo-en.mp3)
  F="[3:a]aresample=48000,aformat=channel_layouts=stereo,adelay=300|300,volume=1.15,highpass=f=80,acompressor=threshold=-20dB:ratio=3:attack=5:release=120[vo];"
else
VID=out/finish; OUT="$DEST/raumplaner-short.mp4"
# Einsätze der Sprachzeilen (gleich wie window.SHORT_VO in director.js)
STARTS=(0.3 4.55 8.85 11.3 15.05 18.85 21.7)
IN=(-framerate 30 -i "$VID/f%04d.png" -i audio/music.wav -i audio/sfx.wav); F=""; MIX=""; idx=3
for n in 1 2 3 4 5 6 7; do
  S=${STARTS[$((n-1))]}; MS=$(python3 -c "print(int($S*1000))")
  IN+=(-i "$(printf 'vo/short/%02d.mp3' $n)")
  F+="[$idx:a]aresample=48000,aformat=channel_layouts=stereo,adelay=${MS}|${MS},volume=1.15[v$n];"; MIX+="[v$n]"; idx=$((idx+1))
done
F+="${MIX}amix=inputs=7:normalize=0:dropout_transition=0,highpass=f=80,acompressor=threshold=-20dB:ratio=3:attack=5:release=120[vo];"
fi
F+="[vo]asplit[vo1][vo2];"
F+="[1:a]volume=0.62[mu];[mu][vo1]sidechaincompress=threshold=0.04:ratio=6:attack=15:release=350[duck];"
F+="[2:a]volume=0.8[fx];"
F+="[duck][fx][vo2]amix=inputs=3:normalize=0,alimiter=limit=0.95,loudnorm=I=-14:TP=-1.5:LRA=9[a];"
F+="[0:v]noise=alls=2:allf=t,format=yuv420p[v]"
ffmpeg -y -loglevel error "${IN[@]}" -filter_complex "$F" -map "[v]" -map "[a]" \
  -c:v libx264 -preset slow -crf 18 -profile:v high -tune film -maxrate 40M -bufsize 80M -r 30 -c:a aac -b:a 256k -ar 48000 -movflags +faststart -shortest "$OUT"
echo "fertig: $OUT"
