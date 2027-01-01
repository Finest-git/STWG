#!/bin/bash
# Baut Lichterwirt.apk. Benötigt (Ubuntu): aapt apksigner zipalign dalvik-exchange libandroid-23-java, JDK
# Lichterwirt benutzt denselben Schlüssel wie Fischdoku. Der Signierschlüssel liegt bewusst nicht im Repository. Für Updates muss es immer derselbe sein.
set -euo pipefail
cd "$(dirname "$0")"
KEY="${LICHTERWIRT_KEY:?Pfad zum Signierschlüssel in LICHTERWIRT_KEY angeben}"; PASS="${LICHTERWIRT_PASS:-fischdoku}"
VERSION=1.0; CODE=1
JAR=/usr/lib/android-sdk/platforms/android-23/android.jar
OUT=$(mktemp -d); trap 'rm -rf "$OUT"' EXIT
mkdir "$OUT/classes"
javac -nowarn -source 8 -target 8 -bootclasspath "$JAR" -d "$OUT/classes" android/src/app/lichterwirt/*.java
dalvik-exchange --dex --min-sdk-version=24 --output="$OUT/classes.dex" "$OUT/classes"
aapt package -f -M android/AndroidManifest.xml -S android/res -A www -I "$JAR" \
  --min-sdk-version 24 --target-sdk-version 34 --version-code $CODE --version-name $VERSION -F "$OUT/a.apk"
(cd "$OUT" && aapt add a.apk classes.dex >/dev/null)
zipalign -f 4 "$OUT/a.apk" "$OUT/b.apk"
apksigner sign --ks "$KEY" --ks-pass "pass:$PASS" --out Lichterwirt.apk "$OUT/b.apk"
apksigner verify --verbose Lichterwirt.apk | head -5
