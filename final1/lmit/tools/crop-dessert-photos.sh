#!/usr/bin/env bash
# Crop the supplied 873 × 1280 dessert sheet. Exclude card numbers, prices,
# text, and borders. No generative edits; retain the original pixels and colour.
set -euo pipefail
source_image=${1:?Provide the original 873x1280 menu PNG}
web_dir=${2:?Provide an output folder for native-size WebP crops}
large_dir=${3:-}
[[ $(magick identify -format '%wx%h' "$source_image") == 873x1280 ]]
mkdir -p "$web_dir"
if [[ -n $large_dir ]]; then mkdir -p "$large_dir"; fi

while read -r name geometry; do
  magick "$source_image" -crop "$geometry" +repage -strip \
    -define webp:lossless=true "$web_dir/$name.webp"
  if [[ -n $large_dir ]]; then
    magick "$source_image" -crop "$geometry" +repage -filter Lanczos \
      -resize 3840x3840 -strip -quality 88 "$large_dir/$name-3840px.webp"
  fi
done <<'CROPS'
fondue-cake 205x158+93+267
london-cake 204x158+370+268
lmit-cake 205x156+646+270
cookies 204x140+94+548
classic-chocolate 203x155+370+549
cheese-madrid 204x154+646+550
lemon-tiramisu 205x146+93+815
tiramisu 203x146+370+816
mango-tiramisu 204x146+646+816
pecan-bites 204x131+93+1069
berry-bites 203x130+370+1069
pomegranate-bites 204x129+646+1070
CROPS
