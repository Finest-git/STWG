/**
 * flims finest · Bexio-Zwischendienst (Google Apps Script)
 * TESTVERSION: prüft nur die Verbindung App -> Google -> Bexio.
 * Legt nichts an und ändert nichts in Bexio.
 *
 * Geheimnisse NICHT hier eintragen, sondern unter
 * Projekteinstellungen -> Skripteigenschaften:
 *   APP_PASSWORT  = langes Zufallspasswort (das gleiche gibst du in der App ein)
 *   BEXIO_TOKEN   = dein Bexio Personal Access Token (optional für den ersten Test)
 */

function doPost(e) {
  var req = {};
  try { req = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (x) {}
  var props = PropertiesService.getScriptProperties();
  var cache = CacheService.getScriptCache();

  // Schutz gegen Ausprobieren: nach 10 falschen Passwörtern 1 Stunde gesperrt
  var fails = Number(cache.get('fails') || 0);
  if (fails >= 10) return out({ ok: false, error: 'Zu viele falsche Versuche. Bitte in einer Stunde nochmals.' });

  var pw = props.getProperty('APP_PASSWORT');
  if (!pw || pw.length < 16) return out({ ok: false, error: 'Im Skript ist noch kein APP_PASSWORT (mind. 16 Zeichen) hinterlegt.' });
  if (String(req.pw || '') !== pw) {
    cache.put('fails', String(fails + 1), 3600);
    return out({ ok: false, error: 'Passwort falsch.' });
  }

  if (req.action === 'ping') {
    var res = { ok: true, google: true, bexio: 'kein Token hinterlegt' };
    var token = props.getProperty('BEXIO_TOKEN');
    if (token) {
      var r = UrlFetchApp.fetch('https://api.bexio.com/2.0/accounts?limit=500', {
        method: 'get', muteHttpExceptions: true,
        headers: { Authorization: 'Bearer ' + token, Accept: 'application/json' }
      });
      var code = r.getResponseCode();
      if (code === 200) {
        var list = JSON.parse(r.getContentText());
        res.bexio = 'ok';
        res.konten = list.filter(function (a) { return /^3\d{3}$/.test(String(a.account_no)); })
                         .map(function (a) { return a.account_no + ' · ' + a.name; });
      } else {
        res.bexio = code === 401 ? 'Token ungültig oder abgelaufen' : 'Bexio-Fehler ' + code;
      }
    }
    return out(res);
  }
  return out({ ok: false, error: 'Unbekannte Aktion.' });
}

function doGet() { return out({ ok: true, info: 'flims finest Bexio-Zwischendienst läuft.' }); }

function out(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
