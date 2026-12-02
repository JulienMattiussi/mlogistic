#!/usr/bin/env bash
# Renders the app icon for Android (launcher, round and adaptive foreground,
# every density), the web favicon and the web app's icons, from the SVG
# sources in design/.
set -euo pipefail

res=android/app/src/main/res
background='#0f172a'

cp design/app-icon.svg public/favicon.svg

# density name, then its scale from mdpi
for entry in mdpi:1 hdpi:1.5 xhdpi:2 xxhdpi:3 xxxhdpi:4; do
  dir="$res/mipmap-${entry%%:*}"
  scale="${entry##*:}"
  icon=$(awk "BEGIN { print int(48 * $scale) }")
  layer=$(awk "BEGIN { print int(108 * $scale) }")
  half=$((layer / 2))

  magick -background none -density 600 design/app-icon.svg -resize "${icon}x${icon}" \
    "$dir/ic_launcher.png"

  magick -size "${layer}x${layer}" "xc:$background" \
    \( -background none -density 600 design/app-icon-foreground.svg -resize "${layer}x${layer}" \) \
    -composite \
    \( +clone -alpha transparent -fill white -draw "circle $half,$half $half,0" \) \
    -compose DstIn -composite -resize "${icon}x${icon}" \
    "$dir/ic_launcher_round.png"

  magick -background none -density 600 design/app-icon-foreground.svg -resize "${layer}x${layer}" \
    "$dir/ic_launcher_foreground.png"
done

# The web app's icons (installed from the browser, iPhone included).
mkdir -p public/icons
magick -background none -density 600 design/app-icon.svg -resize 192x192 public/icons/icon-192.png
magick -background none -density 600 design/app-icon.svg -resize 512x512 public/icons/icon-512.png
for size in 512:icon-maskable-512 180:apple-touch-icon; do
  magick -size "${size%%:*}x${size%%:*}" "xc:$background" \
    \( -background none -density 600 design/app-icon-foreground.svg -resize "${size%%:*}x${size%%:*}" \) \
    -composite "public/icons/${size##*:}.png"
done

echo "Icons rendered in $res/mipmap-*, public/favicon.svg and public/icons/"
