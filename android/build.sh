#!/usr/bin/env bash
set -euo pipefail

root=$(cd "$(dirname "$0")/.." && pwd)
sdk=${ANDROID_HOME:?Set ANDROID_HOME to your Android SDK path}
tools="$sdk/build-tools/35.0.0"
platform="$sdk/platforms/android-35/android.jar"
: "${ANDROID_SIGNING_KEYSTORE:?Set the path to the signing keystore}"
: "${ANDROID_SIGNING_PASSWORD:?Set the signing keystore password}"
export ANDROID_SIGNING_PASSWORD
output=${1:-"$root/android/out/zacznij-trening.apk"}
temp=$(mktemp -d)
trap 'rm -rf "$temp"' EXIT
mkdir -p "$temp/compiled" "$temp/classes" "$temp/dex" "$temp/assets" "$(dirname "$output")"
cp "$root"/{app.js,exercises.js,index.html,hero.webp,icon.png} "$temp/assets/"
sed '/^@import url/d' "$root/style.css" > "$temp/assets/style.css"
"$tools/aapt2" compile --dir "$root/android/res" -o "$temp/compiled"
"$tools/aapt2" link -I "$platform" --manifest "$root/android/AndroidManifest.xml" \
  -A "$temp/assets" -R "$temp/compiled"/*.flat -o "$temp/base.apk"
if [[ -n ${ANDROID_ECJ_JAR:-} ]]; then
  java -jar "$ANDROID_ECJ_JAR" -1.8 -proc:none -classpath "$platform" -d "$temp/classes" "$root/android/src/MainActivity.java"
else
  javac --release 8 -classpath "$platform" -d "$temp/classes" "$root/android/src/MainActivity.java"
fi
jar_tool=${JAVA_HOME:+$JAVA_HOME/bin/}jar
if command -v "$jar_tool" >/dev/null; then
  "$jar_tool" cf "$temp/classes.jar" -C "$temp/classes" .
else
  (cd "$temp/classes" && zip -qr "$temp/classes.jar" .)
fi
"$tools/d8" --min-api 26 --lib "$platform" --output "$temp/dex" "$temp/classes.jar"
(cd "$temp/dex" && zip -q "$temp/base.apk" classes.dex)
"$tools/zipalign" -f -p 4 "$temp/base.apk" "$temp/aligned.apk"
"$tools/apksigner" sign --ks "$ANDROID_SIGNING_KEYSTORE" --ks-key-alias trening \
  --ks-pass env:ANDROID_SIGNING_PASSWORD --out "$output" "$temp/aligned.apk"
"$tools/apksigner" verify --verbose "$output"
