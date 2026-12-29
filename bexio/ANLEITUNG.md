# Bexio-Anbindung mit Google Apps Script (ca. 10 Minuten, am PC)

Das Skript erlaubt der App nur: Konten/MWST/Einheiten lesen, Kontakte suchen und anlegen,
Rechnungen als **Entwurf** anlegen und den Zahlungsstatus der eigenen Rechnungen lesen. Löschen, Buchhaltung, Bank usw. sind nicht möglich.

Wer schon eingerichtet hat und nur das neue Skript braucht: direkt zu **Teil E**.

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
1. In der App auf der Startseite ganz unten **Mehr → Google & Bexio** tippen.
2. Web-App-URL und Passwort eintragen, **Verbindung testen**.
3. Ergebnis:
   - «Google: verbunden» → die App kann mit Google sprechen.
   - «Bexio: verbunden» und eine Liste deiner Ertragskonten → alles funktioniert.

## E. Neues Skript einsetzen (Update, die Adresse bleibt gleich)
1. **script.google.com** öffnen, Projekt «flims finest Bexio» öffnen.
2. Im Editor alles markieren (**Strg+A**) und löschen.
3. Den ganzen neuen Inhalt von `bexio/Code.gs` einfügen und mit **Strg+S** speichern.
4. Oben rechts **Bereitstellen → Bereitstellungen verwalten**.
5. Beim bestehenden Eintrag auf den **Stift (Bearbeiten)** klicken.
6. Bei **Version** «**Neue Version**» wählen und auf **Bereitstellen** klicken.
   (Nicht «Neue Bereitstellung», sonst ändert sich die Adresse.)
7. Fertig. Falls Google nochmals nach Berechtigungen fragt: wie bei Teil 3 zulassen.

## F. Rechnung an Bexio senden (in der App)
1. Rechnung wie gewohnt erfassen, dann **Speichern & an Bexio**.
2. **Zugeteilt an** wählen: 3410 SCA (ich), 3400 NST (Geschäftspartner) oder 3430 FF (GmbH).
   Die App merkt sich die Wahl pro Liegenschaft.
3. MWST prüfen, Kontakt wählen oder **Neuen Kontakt anlegen**.
4. **In Bexio anlegen**. Die Rechnung ist danach in Bexio als Entwurf, mit Link «In Bexio öffnen».
5. In Bexio prüfen, QR-Rechnung erstellen und versenden.

**Rechnungsnummer:** Das Skript (ab Version 6) schaut in Bexio nach der höchsten
vorhandenen Rechnungsnummer und schickt die nächste mit, z. B. nach RE-00164 die RE-00165.
Gelöschte Entwürfe hinterlassen so keine Lücke. Auch Rechnungen, die direkt in Bexio
geschrieben werden (z. B. vom Geschäftspartner), werden berücksichtigt.

## G. Bezahlt-Abgleich (ab Skript-Version 7)
Beim Öffnen von **Rechnungen** in einer Liegenschaft fragt die App Bexio nach dem Status
der gesendeten Rechnungen (höchstens alle 10 Minuten), oder sofort mit **Bexio-Abgleich**.
Was in Bexio bezahlt, teilbezahlt oder storniert ist, wird in der App übernommen.

## H. Automatische Sicherung auf Google Drive (ab Skript-Version 8)
- Nach dem Einsetzen von Version 8 fragt Google beim Bereitstellen nochmals nach Berechtigungen,
  diesmal auch für **Google Drive**. Wie bei Teil 3 zulassen. Das Skript legt nur den Ordner
  **«STWG Sicherung»** an und arbeitet nur darin.
- Die App sichert danach einmal am Tag automatisch (beim Öffnen), mit allen Fotos.
  Fotos werden nur einmal hochgeladen, danach nur noch die neuen.
- Die letzten 60 Tagesstände bleiben erhalten, ältere landen im Drive-Papierkorb.
- **Mehr → Google Drive**: letzte Sicherung sehen, **Jetzt sichern**,
  oder **Wiederherstellen …** (z. B. auf einem neuen Handy: zuerst unter **Mehr → Google & Bexio** URL und
  Passwort eintragen, dann wiederherstellen).

## Sicherheit
- Google-Konto mit **Zwei-Faktor-Anmeldung** schützen.
- Nach 10 falschen Passwörtern sperrt sich der Dienst für 1 Stunde.
- Bei Verlust des Handys: in den Skripteigenschaften einfach ein neues `APP_PASSWORT` setzen.
