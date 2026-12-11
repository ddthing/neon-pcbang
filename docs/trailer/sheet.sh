#!/bin/bash
# sheet.sh out.jpg files... (3 columns)
out=$1; shift; n=$#; args=""; for f in "$@"; do args="$args -i $f"; done
fc=""; for i in $(seq 0 $((n-1))); do fc="$fc[$i:v]scale=640:360[v$i];"; done
for i in $(seq 0 $((n-1))); do fc="$fc[v$i]"; done
lay=""; for i in $(seq 0 $((n-1))); do c=$((i%3)); r=$((i/3)); lay="$lay$((c*640))_$((r*360))|"; done
ffmpeg -y -loglevel error $args -filter_complex "${fc}xstack=inputs=$n:layout=${lay%|}:fill=black" -q:v 4 $out
