# Lichterwirt

Logikspiel für Android mit 100 Leveln in zehn Dörfern. Fackeln leuchten geradeaus bis zum nächsten Haus. Jede Gasse muss hell werden, keine Fackel darf eine andere anleuchten, und die Zahl am Haus sagt, wie viele Fackeln direkt daneben stehen. Mit freispielbaren, begründeten Tipps und einer Rangliste mit virtuellen Spielern. Läuft ohne Internet, ohne Werbung.

- `Lichterwirt.apk`: fertige App (ab Android 7)
- `www/`: das Spiel, auch direkt im Browser über `index.html` spielbar
- `android/`: Android-Hülle
- `node tools/test.js`: prüft alle Level und Tipps
- `node tools/generate.js <Zahl>`: erzeugt alle Level neu. Alte Spielstände passen danach nicht mehr
- `node tools/icons.js`: zeichnet das App-Symbol neu
- `LICHTERWIRT_KEY=/pfad/fischdoku.keystore ./build.sh`: baut die App (gleicher Schlüssel wie Fischdoku)

Der Signierschlüssel gehört nicht ins Repository. Updates lassen sich nur mit demselben Schlüssel über die installierte App installieren. Für ein Update in `build.sh` `CODE` erhöhen.

Schriften: Grenze Gotisch, Alegreya Sans und Barlow (SIL Open Font License, siehe `www/FONT-LICENSE.txt`).
