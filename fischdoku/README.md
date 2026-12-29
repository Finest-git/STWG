# Fischdoku

Logikspiel für Android mit 200 Leveln. In jeder Zeile, jeder Spalte und jedem Farbgebiet schwimmt genau eine Forelle, und Forellen berühren sich nicht. Mit freispielbaren Tipps und einer Rangliste mit virtuellen Spielern. Läuft ohne Internet, ohne Werbung.

- `Fischdoku.apk`: fertige App (ab Android 7)
- `www/`: das Spiel, auch direkt im Browser über `index.html` spielbar
- `android/`: Android-Hülle
- `node tools/test.js`: prüft alle Level und Tipps
- `node tools/generate.js <Zahl>`: hängt 100 neue Level an (etwa 30 Sekunden), vorhandene bleiben gleich
- `FISCHDOKU_KEY=/pfad/fischdoku.keystore ./build.sh`: baut die App

Der Signierschlüssel gehört nicht ins Repository. Updates lassen sich nur mit demselben Schlüssel über die installierte App installieren. Für ein Update in `build.sh` `CODE` erhöhen.

Schriften: Limelight und League Spartan (SIL Open Font License, siehe `www/FONT-LICENSE.txt`).
