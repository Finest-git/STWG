/**
 * flims finest · Bexio-Zwischendienst (Google Apps Script)
 *
 * Erlaubt der STWG-App genau diese Aktionen und sonst nichts:
 *   ping           Verbindung prüfen
 *   meta           Ertragskonten, MWST-Sätze und Einheiten lesen
 *   findContact    Kontakte nach Name suchen
 *   createContact  neuen Kontakt anlegen
 *   createInvoice  Rechnung als ENTWURF anlegen (wird nicht versendet)
 *   invoiceStatus  Status (offen/bezahlt) der eigenen Rechnungen lesen
 *   backup…        Sicherung der App im Google-Drive-Ordner «STWG Sicherung»
 *                  speichern, auflisten und zurückholen (nur in diesem Ordner)
 * In Bexio sind Löschen, Buchhaltung, Bank usw. nicht möglich.
 *
 * Geheimnisse NICHT hier eintragen, sondern unter
 * Projekteinstellungen -> Skripteigenschaften:
 *   APP_PASSWORT  = langes Passwort (mind. 16 Zeichen), das gleiche wie in der App
 *   BEXIO_TOKEN   = Bexio Personal Access Token
 */
var VERSION = 9;
var API = 'https://api.bexio.com';

function doPost(e) {
  var req = {};
  try { req = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (x) {}
  var props = PropertiesService.getScriptProperties();
  var cache = CacheService.getScriptCache();

  var fails = Number(cache.get('fails') || 0);
  if (fails >= 10) return out({ ok: false, error: 'Zu viele falsche Versuche. Bitte in einer Stunde nochmals.' });
  var pw = props.getProperty('APP_PASSWORT');
  if (!pw || pw.length < 16) return out({ ok: false, error: 'Im Skript ist noch kein APP_PASSWORT (mind. 16 Zeichen) hinterlegt.' });
  if (String(req.pw || '') !== pw) {
    cache.put('fails', String(fails + 1), 3600);
    return out({ ok: false, error: 'Passwort falsch.' });
  }
  if (/^backup/.test(String(req.action))) {
    try { return out(backup(req.action, req.data || {})); }
    catch (err) { return out({ ok: false, error: String(err && err.message || err) }); }
  }
  var token = props.getProperty('BEXIO_TOKEN');
  if (req.action === 'ping' && !token) return out({ ok: true, version: VERSION, google: true, bexio: 'kein Token hinterlegt' });
  if (!token) return out({ ok: false, error: 'Im Skript ist kein BEXIO_TOKEN hinterlegt.' });

  try {
    var d = req.data || {};
    switch (req.action) {
      case 'ping': return out(ping(token));
      case 'meta': return out(meta(token));
      case 'findContact': return out(findContact(token, d));
      case 'createContact': return out(createContact(token, d));
      case 'createInvoice': return out(createInvoice(token, d));
      case 'invoiceStatus': return out(invoiceStatus(token, d));
    }
    return out({ ok: false, error: 'Unbekannte Aktion.' });
  } catch (err) {
    return out({ ok: false, error: String(err && err.message || err) });
  }
}

function doGet() { return out({ ok: true, info: 'flims finest Bexio-Zwischendienst läuft.', version: VERSION }); }

function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

function bx(token, method, path, payload) {
  var opt = { method: method, muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + token, Accept: 'application/json' } };
  if (payload !== undefined) { opt.contentType = 'application/json'; opt.payload = JSON.stringify(payload); }
  var r = UrlFetchApp.fetch(API + path, opt), code = r.getResponseCode(), txt = r.getContentText();
  if (code === 401) throw new Error('Bexio: Token ungültig oder abgelaufen.');
  if (code < 200 || code >= 300) {
    var msg = txt;
    try {
      var j = JSON.parse(txt);
      msg = [j.message, j.errors ? (typeof j.errors === 'string' ? j.errors : JSON.stringify(j.errors)) : ''].filter(Boolean).join(' ') || txt;
    } catch (x) {}
    var e = new Error('Bexio-Fehler ' + code + ': ' + String(msg).slice(0, 800)); e.code = code; throw e;
  }
  return txt ? JSON.parse(txt) : null;
}

function me(token) {
  var c = CacheService.getScriptCache(), id = c.get('meid');
  if (!id) { id = String(bx(token, 'get', '/3.0/users/me').id); c.put('meid', id, 21600); }
  return Number(id);
}

function ping(token) {
  var list = bx(token, 'get', '/2.0/accounts?limit=2000');
  return { ok: true, version: VERSION, google: true, bexio: 'ok',
    konten: list.filter(function (a) { return /^3\d{3}$/.test(String(a.account_no)); }).map(function (a) { return a.account_no + ' · ' + a.name; }) };
}

function meta(token) {
  var acc = bx(token, 'get', '/2.0/accounts?limit=2000')
    .filter(function (a) { return /^3\d{3}$/.test(String(a.account_no)) && a.is_active !== false; })
    .map(function (a) { return { id: a.id, no: String(a.account_no), name: a.name }; })
    .sort(function (a, b) { return a.no < b.no ? -1 : 1; });
  var taxes = [];
  try {
    taxes = bx(token, 'get', '/3.0/taxes?scope=active&types=sales_tax')
      .map(function (t) { return { id: t.id, name: t.display_name || t.name || t.code, value: Number(t.value) }; });
  } catch (x) {}
  var units = [];
  try { units = bx(token, 'get', '/2.0/unit').map(function (u) { return { id: u.id, name: u.name }; }); } catch (x) {}
  return { ok: true, version: VERSION, userId: me(token), accounts: acc, taxes: taxes, units: units };
}

function str(v, max) { return String(v == null ? '' : v).trim().slice(0, max || 200); }

function findContact(token, d) {
  var q = str(d.q, 80); if (q.length < 2) return { ok: true, contacts: [] };
  var words = q.split(/\s+/), seen = {}, res = [];
  [q, words[words.length - 1]].forEach(function (term) {
    if (term.length < 2) return;
    var list = bx(token, 'post', '/2.0/contact/search?limit=20', [{ field: 'name_1', value: term, criteria: 'like' }]) || [];
    list.forEach(function (c) {
      if (seen[c.id]) return; seen[c.id] = 1;
      res.push({ id: c.id, name: [c.name_2, c.name_1].filter(Boolean).join(' '), addr: [c.address || [c.street_name, c.house_number].filter(Boolean).join(' '), [c.postcode, c.city].filter(Boolean).join(' ')].filter(Boolean).join(', ') });
    });
  });
  return { ok: true, contacts: res.slice(0, 20) };
}

function createContact(token, d) {
  var last = str(d.last, 120); if (!last) throw new Error('Nachname bzw. Firma fehlt.');
  var uid = me(token), street = str(d.street, 120), m = street.match(/^(.*?)\s+(\d+\s*[a-zA-Z]?)$/);
  var body = {
    contact_type_id: d.type === 'firma' ? 1 : 2,
    name_1: last,
    name_2: d.type === 'firma' ? null : (str(d.first, 120) || null),
    street_name: m ? m[1] : (street || null),
    house_number: m ? m[2] : null,
    postcode: str(d.zip, 12) || null,
    city: str(d.city, 80) || null,
    user_id: uid, owner_id: uid
  };
  // Meldet Bexio ein unbekanntes Feld, wird es weggelassen und nochmals versucht.
  for (var i = 0; i < 4; i++) {
    try { return { ok: true, id: bx(token, 'post', '/2.0/contact', body).id }; }
    catch (err) {
      var m = err.code === 422 && String(err.message).match(/extra form field named \\?"(\w+)/);
      if (!m || !(m[1] in body)) throw err;
      delete body[m[1]];
    }
  }
  throw new Error('Kontakt konnte nicht angelegt werden.');
}

function num(v) { var n = Number(v); if (!isFinite(n)) throw new Error('Ungültige Zahl.'); return n; }

function createInvoice(token, d) {
  var uid = me(token);
  var pos = (d.positions || []).slice(0, 60);
  if (!pos.length) throw new Error('Keine Positionen.');
  var accountId = Math.floor(num(d.accountId)), taxId = d.taxId ? Math.floor(num(d.taxId)) : null;
  var body = {
    title: str(d.title, 80) || 'Rechnung',
    contact_id: Math.floor(num(d.contactId)),
    user_id: uid,
    mwst_type: taxId ? 0 : 2,
    mwst_is_net: true,
    header: str(d.header, 2000),
    api_reference: str(d.ref, 40),
    positions: pos.map(function (p) {
      var o = { type: 'KbPositionCustom', amount: String(num(p.qty)), unit_price: String(num(p.price)), account_id: accountId, text: str(p.text, 1000) };
      if (taxId) o.tax_id = taxId;
      if (p.unitId) o.unit_id = Math.floor(num(p.unitId));
      return o;
    })
  };
  if (/^\d{4}-\d{2}-\d{2}$/.test(String(d.date))) body.is_valid_from = d.date;
  if (/^\d{4}-\d{2}-\d{2}$/.test(String(d.due))) body.is_valid_to = d.due;
  // Nummer: höchste vorhandene Rechnungsnummer in Bexio + 1 (gelöschte Entwürfe
  // hinterlassen so keine Lücke). Gibt es keine, vergibt Bexio sie selbst.
  // Lehnt Bexio die Nummer ab, wird ohne Nummer erneut versucht.
  // Bei anderen Fehlern ein Versuch ohne optionale Felder (Einheit, Kopftext, Referenz).
  var next = '';
  try { next = nextNr(token); } catch (x) {}
  if (next) body.document_nr = next;
  var nr = str(d.nr, 40), inv = null, errs = [], stripped = false, tried = false;
  for (var i = 0; i < 4 && !inv; i++) {
    try { inv = bx(token, 'post', '/2.0/kb_invoice', body); }
    catch (err) {
      if (err.code !== 422) throw err;
      errs.push(err.message);
      if (/document_nr/.test(err.message) && body.document_nr && !tried) { tried = true; delete body.document_nr; }
      else if (/document_nr/.test(err.message) && nr && !body.document_nr) body.document_nr = nr;
      else if (!stripped) { stripped = true; body.positions.forEach(function (p) { delete p.unit_id; }); delete body.header; delete body.api_reference; }
      else break;
    }
  }
  if (!inv) throw new Error(errs.join(' | '));
  return { ok: true, id: inv.id, nr: inv.document_nr, total: inv.total, auto: !body.document_nr, wanted: next };
}

// Höchste Rechnungsnummer (gleiches Präfix wie die neueste Rechnung) + 1, gleiche Stellenzahl.
function nextNr(token) {
  var list = bx(token, 'get', '/2.0/kb_invoice?order_by=id_desc&limit=200') || [];
  var pre = null, max = -1, len = 0;
  list.forEach(function (r) {
    var m = String(r.document_nr || '').match(/^(.*?)(\d+)$/);
    if (!m) return;
    if (pre === null) pre = m[1];
    if (m[1] !== pre) return;
    var n = parseInt(m[2], 10);
    if (n > max) { max = n; len = m[2].length; }
  });
  if (max < 0) return '';
  var s = String(max + 1);
  while (s.length < len) s = '0' + s;
  return pre + s;
}

// Status der angefragten Rechnungen (nur lesen). Bexio-Status: 7 Entwurf, 8 Offen,
// 9 Bezahlt, 16 Teilbezahlt, 19 Storniert; andere gelten als offen.
var STATUS = { 7: 'Entwurf', 8: 'Offen', 9: 'Bezahlt', 16: 'Teilbezahlt', 19: 'Storniert' };
function invoiceStatus(token, d) {
  var want = {}, left = 0, res = {};
  (d.ids || []).slice(0, 500).forEach(function (id) { id = Math.floor(Number(id)); if (id > 0 && !want[id]) { want[id] = 1; left++; } });
  for (var off = 0; off < 3000 && left > 0; off += 500) {
    var list = bx(token, 'get', '/2.0/kb_invoice?order_by=id_desc&limit=500&offset=' + off) || [];
    list.forEach(function (r) {
      if (!want[r.id] || res[r.id]) return;
      left--;
      res[r.id] = { nr: r.document_nr, status: STATUS[r.kb_item_status_id] || 'Offen', total: r.total, offen: r.total_remaining_payments };
    });
    if (list.length < 500) break;
  }
  return { ok: true, invoices: res };
}

// ---------- Sicherung auf Google Drive ----------
// Ordner «STWG Sicherung»: täglich eine Datei stwg-sicherung-JJJJ-MM-TT.json (die letzten 60 bleiben),
// Unterordner «Fotos»: jedes Foto einmal als eigene Datei.
var KEEP = 60;
function bkFolder(key, name, parent) {
  var props = PropertiesService.getScriptProperties(), id = props.getProperty(key);
  if (id) { try { var f = DriveApp.getFolderById(id); if (!f.isTrashed()) return f; } catch (x) {} }
  var f2 = parent ? parent.createFolder(name) : DriveApp.createFolder(name);
  props.setProperty(key, f2.getId());
  return f2;
}
function bkRoot() { return bkFolder('BK_ORDNER', 'STWG Sicherung'); }
function bkPhotos() { return bkFolder('BK_FOTOS', 'Fotos', bkRoot()); }
function bkFiles(folder) { var it = folder.getFiles(), a = []; while (it.hasNext()) a.push(it.next()); return a; }
function bkName(n) { n = String(n || ''); if (!/^stwg-sicherung-\d{4}-\d{2}-\d{2}\.json$/.test(n)) throw new Error('Ungültiger Dateiname.'); return n; }
function bkId(id) { id = String(id || ''); if (!/^[\w-]{1,60}$/.test(id)) throw new Error('Ungültige Foto-ID.'); return id; }

function backup(action, d) {
  var lock = LockService.getScriptLock(); lock.waitLock(30000);
  try {
    if (action === 'backupSave') {
      var json = String(d.json || '');
      if (json.indexOf('"app":"stwg-verwaltung"') < 0) throw new Error('Keine Sicherung der App.');
      var root = bkRoot(), name = 'stwg-sicherung-' + Utilities.formatDate(new Date(), 'Europe/Zurich', 'yyyy-MM-dd') + '.json';
      var files = bkFiles(root).filter(function (f) { return /^stwg-sicherung-.*\.json$/.test(f.getName()); });
      files.forEach(function (f) { if (f.getName() === name) f.setTrashed(true); });
      root.createFile(name, json, 'application/json');
      files = files.filter(function (f) { return f.getName() !== name; })
        .sort(function (a, b) { return a.getName() < b.getName() ? 1 : -1; });
      files.slice(KEEP - 1).forEach(function (f) { f.setTrashed(true); });
      return { ok: true, name: name, size: json.length };
    }
    if (action === 'backupPhotoList') {
      return { ok: true, ids: bkFiles(bkPhotos()).map(function (f) { return f.getName().replace(/\.txt$/, ''); }) };
    }
    if (action === 'backupPhoto') {
      var id = bkId(d.id), data = String(d.data || '');
      if (!/^data:image\/[\w.+-]+;base64,/.test(data)) throw new Error('Kein Bild.');
      var ph = bkPhotos();
      if (!ph.getFilesByName(id + '.txt').hasNext()) ph.createFile(id + '.txt', data, 'text/plain');
      return { ok: true };
    }
    if (action === 'backupList') {
      return { ok: true, files: bkFiles(bkRoot()).filter(function (f) { return /^stwg-sicherung-.*\.json$/.test(f.getName()); })
        .map(function (f) { return { name: f.getName(), size: f.getSize() }; })
        .sort(function (a, b) { return a.name < b.name ? 1 : -1; }) };
    }
    if (action === 'backupGet') {
      var it = bkRoot().getFilesByName(bkName(d.name));
      if (!it.hasNext()) throw new Error('Sicherung nicht gefunden.');
      return { ok: true, json: it.next().getBlob().getDataAsString() };
    }
    if (action === 'backupPhotoGet') {
      var ph2 = bkPhotos(), res = {};
      (d.ids || []).slice(0, 20).forEach(function (x) {
        var i2 = ph2.getFilesByName(bkId(x) + '.txt');
        if (i2.hasNext()) res[x] = i2.next().getBlob().getDataAsString();
      });
      return { ok: true, photos: res };
    }
    throw new Error('Unbekannte Aktion.');
  } finally { lock.releaseLock(); }
}
