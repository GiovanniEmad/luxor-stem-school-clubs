#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
: "${TOOLS:?Set TOOLS to Android build tools 35}" "${PLATFORM:?Set PLATFORM to android.jar}" "${KEYSTORE:?Set KEYSTORE}" "${SIGNING_PASSWORD:?Set SIGNING_PASSWORD}"
dest="${OUTPUT_DIR:-$PWD/dist}"
mkdir -p "$dest" android-build/{classes,dex,res/drawable-nodpi}
cp ../windows/dist-icon.png android-build/res/drawable-nodpi/launcher.png
"$TOOLS/aapt" package -f -M AndroidManifest.xml -S android-build/res -A ../windows/dist -I "$PLATFORM" -F android-build/resources.apk
if [ -n "${ECJ:-}" ]; then
 java -jar "$ECJ" -8 -proc:none -bootclasspath "$PLATFORM:$TOOLS/core-lambda-stubs.jar" -d android-build/classes ClubActivity.java
else
 javac -source 8 -target 8 -bootclasspath "$PLATFORM:$TOOLS/core-lambda-stubs.jar" -d android-build/classes ClubActivity.java
fi
"$TOOLS/d8" --lib "$PLATFORM" --min-api 26 --output android-build/dex android-build/classes/eg/luxorstem/clubs/*.class
(cd android-build/dex && "$TOOLS/aapt" add ../resources.apk classes.dex)
"$TOOLS/zipalign" -f -p 4 android-build/resources.apk android-build/aligned.apk
"$TOOLS/apksigner" sign --ks "$KEYSTORE" --ks-pass env:SIGNING_PASSWORD --key-pass env:SIGNING_PASSWORD --out "$dest/LuxorSTEMClubs.apk" android-build/aligned.apk
"$TOOLS/apksigner" verify --verbose "$dest/LuxorSTEMClubs.apk"
"$TOOLS/aapt" dump badging "$dest/LuxorSTEMClubs.apk" | grep -E 'package:|launchable|targetSdk|sdkVersion'
