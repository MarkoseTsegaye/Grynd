#!/usr/bin/env bash
# Regenerate every app, PWA and store icon from the one master mark.
#
#   bash scripts/generate-icons.sh
#
# Requires ImageMagick (`magick` or `convert`). It is a system tool, not a
# project dependency — the generated PNGs are committed, so nothing at build
# time needs it.
#
# Why this exists. The old icon.png had a rounded tile and drop shadow baked
# into the image. iOS (native and PWA) applies its own corner mask, so it
# rendered as a rounded square inside a rounded square. Three of the four other
# assets were Expo's template placeholders: adaptive-icon.png and
# splash-icon.png were byte-identical copies of the grid-and-circles image, and
# favicon.png was Expo's cube — so an Android build would have shipped Expo's
# logo, and the PWA's browser tab already did.
#
# Source of truth: design/assets/mark.png — the lime G-and-bolt on transparent,
# 742x653. It was extracted once from the legacy icon with a saturation mask
# (the mark is saturated lime, the baked tile is neutral grey, so this isolates
# it without the tile's rim highlight that a luminance mask picked up):
#
#   convert legacy-icon.png -colorspace HSL -channel G -separate +channel \
#     -level 30%,70% alpha.png
#   convert legacy-icon.png alpha.png -alpha off \
#     -compose CopyOpacity -composite -trim +repage design/assets/mark.png
#
# The mark keeps its original pixels, including its yellow-to-green gradient —
# it is recomposed here, not redrawn. The background runs the theme's
# `surface-1` -> `surface-0` (src/shared/theme/colors.ts).
set -euo pipefail

cd "$(dirname "$0")/.."

if command -v magick >/dev/null 2>&1; then IM=(magick)
elif command -v convert >/dev/null 2>&1; then IM=(convert)
else
  echo "generate-icons: ImageMagick is required (magick or convert)." >&2
  exit 1
fi

MARK=design/assets/mark.png
SURFACE_1='#141414'
SURFACE_0='#0A0A0A'

[[ -f "$MARK" ]] || { echo "generate-icons: missing $MARK" >&2; exit 1; }

# opaque <size> <mark-width-fraction> <out>
#   Full-bleed square on the surface gradient. No rounded corners and no alpha:
#   the OS masks the corners itself, and the App Store rejects transparency.
opaque() {
  local size=$1 frac=$2 out=$3
  local w
  w=$(awk -v s="$size" -v f="$frac" 'BEGIN { printf "%d", s * f }')
  "${IM[@]}" -size "${size}x${size}" "gradient:${SURFACE_1}-${SURFACE_0}" \
    \( "$MARK" -resize "${w}x" \) -gravity center -composite \
    -alpha remove -alpha off -strip "$out"
}

# transparent <size> <mark-width-fraction> <out>
#   Mark alone on transparency, for Android's adaptive foreground and the
#   splash image (both get their background colour from app config).
transparent() {
  local size=$1 frac=$2 out=$3
  local w
  w=$(awk -v s="$size" -v f="$frac" 'BEGIN { printf "%d", s * f }')
  "${IM[@]}" -size "${size}x${size}" xc:none \
    \( "$MARK" -resize "${w}x" \) -gravity center -composite -strip "$out"
}

# Native app icon (iOS + Expo). 0.58 keeps the mark well inside Apple's grid.
opaque 1024 0.58 assets/icon.png

# PWA. apple-touch-icon is what iOS reads for the home-screen icon.
opaque 180 0.58 public/apple-touch-icon.png
opaque 192 0.58 public/icon-192.png
opaque 512 0.58 public/icon-512.png
# Maskable: Android and Chrome may crop to a circle of 80% diameter, so the
# mark's bounding-box diagonal has to fit inside that.
opaque 512 0.50 public/icon-maskable-512.png

# Favicon: an opaque tile, so the lime mark still reads on a light tab strip.
opaque 48 0.70 assets/favicon.png

# Android adaptive foreground: the launcher shows the central 66% (72/108 dp)
# and may cut it to a circle, so the mark sits well inside it.
transparent 1024 0.44 assets/adaptive-icon.png

# Splash image: expo-splash-screen scales it to `imageWidth`; the padding here
# only sets how much of that width the mark fills.
transparent 1024 0.72 assets/splash-icon.png

echo "generate-icons: done"
for f in assets/icon.png public/apple-touch-icon.png public/icon-192.png \
  public/icon-512.png public/icon-maskable-512.png assets/favicon.png \
  assets/adaptive-icon.png assets/splash-icon.png; do
  "${IM[@]}" identify -format "  %f  %wx%h  alpha=%A  %b\n" "$f" 2>/dev/null \
    || identify -format "  %f  %wx%h  alpha=%A  %b\n" "$f"
done
