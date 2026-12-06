# Bexio-Test mit Google Apps Script (ca. 10 Minuten, am PC)

Dieser Test prüft nur die Verbindung. Er legt in Bexio **nichts** an und ändert nichts.

## 1. Skript anlegen
1. Öffne **script.google.com** und melde dich mit deinem Google-Konto an.
2. Klicke **Neues Projekt**. Oben links den Namen auf «flims finest Bexio» ändern.
3. Lösche den vorhandenen Text im Editor und füge den ganzen Inhalt von
   `bexio/Code.gs` aus dem GitHub-Projekt ein. Mit **Strg+S** speichern.

## 2. Passwort und Token hinterlegen (geheim, nicht im Code)
1. Links auf das **Zahnrad (Projekteinstellungen)**.
2. Ganz unten **Skripteigenschaften → Skripteigenschaft hinzufügen**:
   - Eigenschaft `APP_PASSWORT`, Wert: ein langes Zufallspasswort, mind. 16 Zeichen
     (z.B. aus deinem Passwort-Manager). Gut aufschreiben, du brauchst es in der App.
   - Eigenschaft `BEXIO_TOKEN`, Wert: dein Bexio-Token von developer.bexio.com/pat
     (kannst du für den ersten Test auch weglassen).
3. **Skripteigenschaften speichern**.

## 3. Veröffentlichen
1. Oben rechts **Bereitstellen → Neue Bereitstellung**.
2. Beim Zahnrad «Typ auswählen» **Web-App** wählen.
3. **Ausführen als: Ich**, **Zugriff: Jeder**.
   («Jeder» ist nötig, damit die App ohne Google-Login anfragen kann.
   Geschützt ist es durch dein Passwort.)
4. **Bereitstellen**. Google fragt nach Berechtigungen: dein Konto wählen,
   bei «Google hat diese App nicht überprüft» auf **Erweitert → Zu … wechseln (unsicher)**
   und **Zulassen**. Das ist normal bei eigenen Skripten.
5. Die **Web-App-URL** kopieren (beginnt mit `https://script.google.com/macros/s/…/exec`).

## 4. In der App testen
1. In der App ganz unten auf der Startseite auf **Bexio** tippen.
2. Web-App-URL und Passwort eintragen, **Verbindung testen**.
3. Ergebnis:
   - «Google: verbunden» → die App kann mit Google sprechen.
   - «Bexio: verbunden» und eine Liste deiner Ertragskonten → alles funktioniert.

## Sicherheit
- Google-Konto mit **Zwei-Faktor-Anmeldung** schützen.
- Nach 10 falschen Passwörtern sperrt sich der Dienst für 1 Stunde.
- Bei Verlust des Handys: in den Skripteigenschaften einfach ein neues `APP_PASSWORT` setzen.
