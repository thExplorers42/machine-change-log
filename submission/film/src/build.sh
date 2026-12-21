#!/usr/bin/env bash
# Builds the Machine Change Log film on a burst VM (never on the laptop: it renders ~5,900 frames and runs ffmpeg).
#
#   burst run -s d16 -t 60 -i <bundle>/film -o <out> -- 'bash $IN/film/src/build.sh $IN/film $OUT'
#
# <bundle>/film mirrors submission/film: src/ plus the raw/ files the edit uses (takes, casts, audio, fonts, diff,
# assets, redact.json). Writes to OUT: machine-change-log.mp4, machine-change-log_voice-only.mp4, narration.srt,
# levels.png, frames/ (key frames and a contact sheet), probe.json, loudness.txt, build.log.
set -euo pipefail
FILM="$1"
OUT="$2"
mkdir -p "$OUT/work" "$OUT/frames"
exec > >(tee -a "$OUT/build.log") 2>&1
cd "$FILM"
PY=(uv run -q --python 3.12 --with numpy --with opencv-python-headless --with pillow --with pyte python)
echo "== $(date -u +%FT%TZ) start on $(nproc) cpus; $(ffmpeg -version | head -1)"

"${PY[@]}" src/render.py --timeline "$OUT/work/timeline.json"
"${PY[@]}" src/mix.py --timeline "$OUT/work/timeline.json" --out-dir "$OUT/work/audio" > "$OUT/work/mix.log" 2>&1 &
MIX=$!
time "${PY[@]}" src/render.py --out "$OUT/work/video.mp4" --jobs 6
wait $MIX || { cat "$OUT/work/mix.log"; exit 1; }
cat "$OUT/work/mix.log"

echo "== mux"
for v in mix voice; do
  name=machine-change-log; [ $v = voice ] && name=machine-change-log_voice-only
  ffmpeg -y -v error -i "$OUT/work/video.mp4" -i "$OUT/work/audio/$v.wav" -map 0:v:0 -map 1:a:0 -c:v copy \
    -c:a aac -b:a 192k -ar 48000 -shortest -movflags +faststart "$OUT/$name.mp4"
done
cp "$OUT/work/audio/narration.srt" "$OUT/work/audio/levels.png" "$OUT/"

echo "== check"
ffprobe -v error -show_entries format=duration,size,bit_rate:stream=codec_name,width,height,r_frame_rate,sample_rate,channels \
  -of json "$OUT/machine-change-log.mp4" | tee "$OUT/probe.json"
ffmpeg -nostats -i "$OUT/machine-change-log.mp4" -af ebur128=peak=true -f null - 2>&1 | sed -n '/Summary:/,$p' | tee "$OUT/loudness.txt"

echo "== frames"
for t in 5.0 33.0 50.6 62.6 78.0 86.8 93.0 100.2 108.7 114.9 120.6 124.9 133.4 140.9 149.6 156.4 171.9 181.5 186.6 191.0; do
  ffmpeg -y -v error -ss "$t" -i "$OUT/machine-change-log.mp4" -frames:v 1 "$OUT/frames/k$(printf '%06.2f' "$t").png"
done
ffmpeg -y -v error -i "$OUT/machine-change-log.mp4" -vf "fps=1/5,scale=384:-1,tile=8x5:padding=4:color=black" -frames:v 1 "$OUT/frames/contact-sheet.png"
ffmpeg -y -v error -i "$OUT/machine-change-log.mp4" -vn -ac 1 -ar 24000 -b:a 64k "$OUT/work/mix_qc.mp3"   # for a transcript check
rm -rf "$OUT/work/video.mp4.parts" "$OUT/work/audio/"*.wav
echo "== $(date -u +%FT%TZ) done"
