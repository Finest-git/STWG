# Automatische Sicherung auf Google Drive – ohne Bexio

Für alle, die die App testen oder nutzen und ihre Daten **automatisch in ihrem eigenen
Google Drive** sichern möchten. Bexio braucht es dafür nicht.

**Dauer:** ca. 10 Minuten. **Am besten am PC oder Laptop**, der Google-Editor ist auf dem Handy mühsam.
**Du brauchst:** ein eigenes Google-Konto (z. B. Gmail) und die App auf deinem Handy.

> Wichtig: Jede Person richtet **ihr eigenes** Skript ein. Deine Daten landen so nur in
> deinem eigenen Drive, und niemand sonst kommt an sie heran.

---

## 1. Skript anlegen
1. Öffne **script.google.com** und melde dich mit deinem Google-Konto an.
2. Klicke **Neues Projekt**. Oben links den Namen auf **«STWG Sicherung»** ändern.
3. Öffne in einem zweiten Fenster die Datei
   **github.com/Finest-git/STWG/blob/main/bexio/Code.gs** und klicke oben rechts auf das
   Symbol **«Copy raw file»** (zwei Blätter). Damit ist der ganze Text kopiert.
4. Zurück im Google-Editor: den vorhandenen Text löschen, den kopierten Text einfügen
   und mit **Strg+S** (Mac: **Cmd+S**) speichern.

## 2. Passwort festlegen
1. Links auf das **Zahnrad (Projekteinstellungen)**.
2. Ganz unten **Skripteigenschaften → Skripteigenschaft hinzufügen**:
   - Eigenschaft: `APP_PASSWORT`
   - Wert: ein langes Passwort mit **mindestens 16 Zeichen**, am besten aus einem
     Passwort-Manager. Gut aufschreiben, du brauchst es gleich in der App.
3. **Skripteigenschaften speichern**.

Einen `BEXIO_TOKEN` brauchst du **nicht**.

## 3. Google Drive erlauben
1. Links auf **Editor** (das Symbol `< >`).
2. Oben in der Leiste in der Auswahl neben «Debuggen» die Funktion **bkRoot** wählen.
3. Auf **Ausführen** klicken.
4. Google fragt nach Berechtigungen: **Berechtigungen prüfen** → dein Konto wählen →
   bei «Google hat diese App nicht überprüft» auf **Erweitert** → **Zu STWG Sicherung
   wechseln (unsicher)** → **Zulassen**.
   Das ist normal bei eigenen Skripten: Du erlaubst es dir selbst.
5. Unten erscheint «Ausführung abgeschlossen». In deinem Drive gibt es jetzt den
   Ordner **«STWG Sicherung»**. Das Skript arbeitet nur in diesem Ordner.

## 4. Veröffentlichen
1. Oben rechts **Bereitstellen → Neue Bereitstellung**.
2. Beim Zahnrad «Typ auswählen» **Web-App** wählen.
3. **Ausführen als: Ich**, **Zugriff: Jeder**.
   («Jeder» ist nötig, damit die App ohne Google-Anmeldung anfragen kann.
   Geschützt ist alles durch dein Passwort.)
4. **Bereitstellen** und die **Web-App-URL** kopieren
   (beginnt mit `https://script.google.com/macros/s/…` und endet mit `/exec`).
   Schick sie dir z. B. per Mail an dich selbst, damit du sie auf dem Handy hast.

## 5. In der App verbinden
1. In der App auf der Startseite ganz unten **Mehr → Google Drive** tippen,
   dann **Google-Skript verbinden**.
2. **Web-App-URL** und **Passwort** eintragen, **Speichern & Verbindung testen**.
3. Es erscheint **«Google: verbunden ✓»**.
   Der Hinweis «Bexio: kein Token hinterlegt» ist richtig so und für die Sicherung egal.

## 6. Erste Sicherung
1. **Mehr → Google Drive → Jetzt sichern**.
2. Nach kurzer Zeit erscheint «Gesichert». Im Drive-Ordner «STWG Sicherung» liegt jetzt
   eine Datei `stwg-sicherung-JJJJ-MM-TT.json`, die Fotos im Unterordner «Fotos».

**Ab jetzt sichert die App einmal am Tag automatisch**, wenn du sie öffnest.
Die letzten 60 Tage bleiben erhalten. Fotos werden nur einmal hochgeladen.

---

## Neues Handy oder App gelöscht?
1. App öffnen, **Mehr → Google Drive → Google-Skript verbinden**, URL und Passwort eintragen.
2. **Mehr → Google Drive → Wiederherstellen …** und den gewünschten Tag wählen.

Achtung: Wiederherstellen **ersetzt** alle Daten auf dem Handy durch die Sicherung.

## Wenn etwas nicht klappt
| Meldung | Lösung |
|---|---|
| «Keine Verbindung zu Google» | URL prüfen (endet mit `/exec`), bei Teil 4 «Zugriff: Jeder» gewählt? Online? |
| «Passwort falsch» | Passwort genau wie in den Skripteigenschaften eintragen. |
| «Keine Berechtigung … DriveApp» | Teil 3 nochmals machen (Funktion **bkRoot** ausführen und zulassen). |
| «Zu viele falsche Versuche» | Eine Stunde warten. |

## Sicherheit
- Gib **niemandem** deine Web-App-URL zusammen mit dem Passwort. Wer beides hat, kann deine Sicherungen laden.
- Schütze dein Google-Konto mit der **Zwei-Faktor-Anmeldung**.
- Handy verloren? In den Skripteigenschaften ein neues `APP_PASSWORT` setzen, dann ist das alte ungültig.
- Skript-Updates (selten nötig): siehe `ANLEITUNG.md`, Teil E.
