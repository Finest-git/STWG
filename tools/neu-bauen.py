"""Baut die neue App (neu/index.html) aus der alten App (index.html).
Gleiche Funktionen, eigenes Design (tools/neu-design.css), eigener Speicher.
Aufruf im Projektordner:  python3 tools/neu-bauen.py"""
import os
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
import re
src=open(os.path.join(ROOT,'index.html')).read(); s=src
def rep(a,b,cnt=1):
    global s; n=s.count(a); assert n==cnt,(n,a[:70]); s=s.replace(a,b)
for f in ['karte.webp','kopf.webp','logo.png']:
    s=re.sub(r"(?<![\w/.])"+re.escape(f), '../'+f, s)
rep("<title>STWG Verwaltung</title>","<title>flims finest Hauswart</title>")
rep('<link rel="icon" href="icon-192.png">','<link rel="icon" href="icon-192.png">')
rep("indexedDB.open('stwg-verwaltung',1)","indexedDB.open('stwg-neu',1)")
rep("'use strict';","""'use strict';
/* Neue App: eigener Speicher unter derselben Webadresse. Nur «stwg-gd-owner» wird mit der alten App geteilt. */
var SHARED_LS={'stwg-gd-owner':1};
var localStorage=(function(){ var L=window.localStorage, px=function(k){ k=String(k); return SHARED_LS[k]?k:'neu:'+k; };
  return {getItem:function(k){ return L.getItem(px(k)); },setItem:function(k,v){ L.setItem(px(k),v); },removeItem:function(k){ L.removeItem(px(k)); }}; })();
/* Beim ersten Start: Daten und Einstellungen der alten App einmalig kopieren */
function idbOpenRaw(name,create){ return new Promise(function(res){
  var r; try{ r=indexedDB.open(name,1); }catch(e){ res(null); return; }
  r.onupgradeneeded=function(){ if(!create){ try{ r.transaction.abort(); }catch(e){} return; } var d=r.result; ['units','entries','settings','photos'].forEach(function(n){ if(!d.objectStoreNames.contains(n)) d.createObjectStore(n,{keyPath:'id'}); }); };
  r.onsuccess=function(){ res(r.result); }; r.onerror=function(){ res(null); };
}); }
function idbGetAll(db,st){ return new Promise(function(res){ try{ var q=db.transaction(st).objectStore(st).getAll(); q.onsuccess=function(){ res(q.result||[]); }; q.onerror=function(){ res([]); }; }catch(e){ res([]); } }); }
async function migrateOld(){
  var L=window.localStorage; try{ if(L.getItem('neu:migrated')) return 0; }catch(e){ return 0; }
  var nu=await idbOpenRaw('stwg-neu',true); if(!nu) return 0;
  var have=await idbGetAll(nu,'units'); if(have.length){ nu.close(); try{ L.setItem('neu:migrated',String(Date.now())); }catch(e){} return 0; }
  var old=await idbOpenRaw('stwg-verwaltung',false), n=0;
  if(old && old.objectStoreNames.contains('units')){
    var stores=['units','entries','settings','photos'];
    for(var i=0;i<stores.length;i++){
      var rows=await idbGetAll(old,stores[i]); if(stores[i]==='units') n=rows.length; if(!rows.length) continue;
      await new Promise(function(res){ var tx=nu.transaction(stores[i],'readwrite'), os=tx.objectStore(stores[i]); rows.forEach(function(r){ os.put(r); }); tx.oncomplete=res; tx.onerror=tx.onabort=res; });
    }
    old.close();
    try{ for(var k=0;k<L.length;k++){ var key=L.key(k); if(key&&key.indexOf('stwg-')===0&&!SHARED_LS[key]&&key!=='stwg-design'&&key!=='stwg-accent') L.setItem('neu:'+key,L.getItem(key)); } }catch(e){}
  }
  nu.close();
  try{ L.setItem('neu:migrated',String(Date.now())); }catch(e){}
  return n;
}""")
rep("    IDB=await idbOpen(); await loadAll();","    var MIG=await migrateOld(); IDB=await idbOpen(); await loadAll(); if(MIG) setTimeout(function(){ toast('Willkommen in der neuen App. '+MIG+' Liegenschaft'+(MIG>1?'en':'')+' aus der alten App übernommen. Die alte App bleibt unverändert.'); },600);")
open(os.path.join(ROOT,'neu','index.html'),'w').write(s)
print('ok',len(s))

# ===== Teil 2: nur in der neuen App =====
s=open(os.path.join(ROOT,'neu','index.html')).read()
def rep(a,b,cnt=1):
    global s; n=s.count(a); assert n==cnt,(n,a[:70]); s=s.replace(a,b)
rep("var APP_NEU=false;","var APP_NEU=true;")
rep("function ndOn(){ return lookGet('design','neu')==='neu'; }","function ndOn(){ return true; }")
rep("<meta name=\"theme-color\" content=\"#0f4c5c\">","<meta name=\"theme-color\" content=\"#0f5e57\">")
rep("  r.classList.toggle('nd',nd);","  r.classList.toggle('nd',nd); r.classList.add('alp'); a='';")
rep("var mt=document.querySelector('meta[name=theme-color]'), c='#0f4c5c';","var mt=document.querySelector('meta[name=theme-color]'), c=(r.getAttribute('data-theme')==='dark'||(!t&&matchMedia('(prefers-color-scheme: dark)').matches))?'#0e1714':'#f5f2ec';")
rep("  if(mt) mt.setAttribute('content',c);\n}","  if(mt) mt.setAttribute('content',c);\n}\nfunction openLookNeu(){ var t=lookGet('theme',''); var o=function(v,l){ return '<button class=\"lkb'+(v===t?' on':'')+'\" data-act=\"look-t\" data-id=\"'+v+'\">'+l+'</button>'; };\n  sheet('Design','<div class=\"lkg\"><b>Hell oder dunkel</b><div class=\"lkr\">'+o('','Automatisch')+o('light','Hell (Papier)')+o('dark','Dunkel (Nacht)')+'</div><p class=\"hint\">«Automatisch» folgt der Einstellung des Handys.</p></div>'); }")
rep("  else if(a==='look-t') lookSet('theme',id);","  else if(a==='look-t'){ try{ localStorage.setItem('stwg-theme',id); }catch(e){} applyLook(); render(); openLookNeu(); }")
rep("  else if(a==='look-open')","  else if(a==='look-open'){ openLookNeu(); }\n  else if(a==='look-open-alt')")
# Navigation mit Kamera in der Mitte
rep("""  var items=[['today','Heute',ICON.today],['units','Liegenschaften',ICON.unit],['cal','Kalender',ICON.appointment],['search','Suche',ICON.search]];
  return tmrBar()+'<div class="in">'+items.map(function(it){""","""  var items=[['today','Heute',ICON.today],['units','Objekte',ICON.unit],['fab'],['cal','Kalender',ICON.appointment],['search','Suche',ICON.search]];
  return tmrBar()+'<div class="in">'+items.map(function(it){
    if(it[0]==='fab') return '<button class="nfab" data-act="quick-photo" aria-label="Schaden fotografieren">'+svg(ICON.camera,28)+'</button>';""")
# Einsatz-Leiste öffnet den Vor-Ort-Modus
rep("""<button class="tmain" data-act="open-unit" data-id="'+esc(t.unit)+'">""","""<button class="tmain" data-act="vo-open">""")
rep("""  tmrSet({unit:uid,start:Date.now(),house:(S.unitId===uid&&S.house)||''}); render();
  toast('Einsatz läuft. Beim Gehen auf «Stopp» tippen.');""","""  S.voMin=false; tmrSet({unit:uid,start:Date.now(),house:(S.unitId===uid&&S.house)||''}); render(); window.scrollTo(0,0);""")
# Vor-Ort-Modus im render()
rep("""  app.innerHTML = S.nav==='cal' ? calView()""","""  var vt=tmrGet(), vo=!!(vt && unitById(vt.unit) && !S.voMin);
  document.body.classList.toggle('vorort',vo); document.documentElement.classList.toggle('vorort',vo); var tmc=document.querySelector('meta[name=theme-color]'); if(vo&&tmc) tmc.setAttribute('content','#0e1714'); else if(tmc) applyLook();
  if(vo){ app.innerHTML=vorortView(vt); nav.hidden=true; nav.innerHTML=''; return; }
  app.innerHTML = S.nav==='cal' ? calView()""")
rep("""setInterval(function(){ var el=document.getElementById('tmr-t'), t=tmrGet(); if(el&&t) el.textContent=tmrDur(Date.now()-t.start); },15000);""",
"""setInterval(function(){ var t=tmrGet(); if(!t) return; ['tmr-t','vo-t'].forEach(function(i){ var el=document.getElementById(i); if(el) el.textContent=tmrDur(Date.now()-t.start); }); var hq=document.getElementById('vo-h'); if(hq) hq.textContent=hrs(Math.max(0.25,Math.round((Date.now()-t.start)/900000)/4)); },15000);
function vorortView(t){
  var u=unitById(t.unit), a=new Date(t.start), today=ymd();
  var todo=dueItems(t.unit).filter(function(x){ return x.e.kind==='task' && x.n<=7; }).slice(0,8);
  var done=S.entries.filter(function(e){ return e.unit===t.unit && e.kind==='task' && e.lastDone===today; }).slice(0,6);
  var dm=S.entries.filter(function(e){ return e.unit===t.unit && e.kind==='damage' && isOpen(e); });
  var tile=function(act,k,ic,t2,cls){ return '<button class="vot '+cls+'" data-act="'+act+'"'+(k?' data-k="'+k+'"':'')+'>'+svg(ic,30)+'<b>'+t2+'</b></button>'; };
  var h='<div class="vo"><div class="vohd">'+crest(u,40)+'<div class="vot1"><small>VOR ORT</small><b>'+esc(u.name)+'</b></div><span class="vorun"><i></i>läuft</span></div>'+
    '<div class="voclock"><div id="vo-t">'+tmrDur(Date.now()-t.start)+'</div><p>seit '+z2(a.getHours())+':'+z2(a.getMinutes())+' Uhr · ≈ <span id="vo-h">'+hrs(Math.max(0.25,Math.round((Date.now()-t.start)/900000)/4))+'</span> Std.</p></div>'+
    '<div class="vogrid">'+tile('quick-photo','',ICON.camera,'Schaden-Foto','c1')+tile('quick-receipt','',ICON.expense,'Quittung','c2')+tile('quick-k','meter',ICON.meter,'Zählerstand','c3')+tile('quick','',ICON.task,'Weiteres erfassen','c4')+'</div>';
  if(dm.length) h+='<div class="vosec">OFFENE SCHÄDEN</div><div class="volist">'+dm.slice(0,3).map(function(e){ return '<button class="vorow" data-act="open-entry" data-id="'+esc(e.id)+'">'+svg(ICON.damage,20)+'<span>'+esc(e.title)+'<small>'+esc([e.area,e.status].filter(Boolean).join(' · '))+'</small></span></button>'; }).join('')+'</div>';
  h+='<div class="vosec">HIER ZU TUN</div><div class="volist">'+
    (todo.length||done.length?done.map(function(e){ return '<div class="vorow done">'+checkBtn(e,true)+'<span>'+esc(e.title)+'</span></div>'; }).join('')+todo.map(function(x){ return '<div class="vorow">'+checkBtn(x.e,false)+'<button class="vomain" data-act="open-entry" data-id="'+esc(x.e.id)+'">'+esc(x.e.title)+'<small>'+(x.n<0?'überfällig':x.n===0?'heute':'in '+x.n+(x.n===1?' Tag':' Tagen'))+'</small></button></div>'; }).join(''):'<p class="voempty">Für diese Woche ist hier nichts fällig.</p>')+'</div>'+
    '<div class="vofoot"><button class="vostop" data-act="tmr-stop"><i></i>Einsatz beenden · Rapport</button><div class="vosub"><button data-act="vo-min">Zur Übersicht</button><button data-act="tmr-x">Verwerfen</button></div></div></div>';
  return h;
}
function nextCard(){
  var it=dueItems(), t=tmrGet();
  var x=it.filter(function(y){ return y.n<=0 && (y.e.kind==='task'||y.e.kind==='appointment'); })[0] || it.filter(function(y){ return y.n<=7; })[0];
  if(!x) return '';
  var e=x.e, u=x.u, hn=e.house?houseOf(u,e.house):'', when=x.n<0?('überfällig seit '+(-x.n)+(x.n===-1?' Tag':' Tagen')):x.n===0?('heute'+(e.time?' · '+e.time+' Uhr':'')):fmtDate(x.d)+(e.time?' · '+e.time+' Uhr':'');
  var act=t?(t.unit===u.id?'<button class="btn nxgo" data-act="vo-open">'+svg(IC2.play,20)+'Zum Einsatz</button>':'')
    :'<button class="btn nxgo" data-act="tmr-start" data-id="'+esc(u.id)+'">'+svg(IC2.play,20)+'Einsatz starten</button>';
  return '<section class="nxcard'+(x.n<0?' late':'')+'"><small>ALS NÄCHSTES · '+esc(when.toUpperCase())+'</small><button class="nxt" data-act="open-entry" data-id="'+esc(e.id)+'">'+esc(e.title)+'</button>'+
    '<p>'+udot(u)+esc(u.name)+(hn?' · '+esc(hn):'')+'</p><div class="nxa">'+act+(e.kind==='task'?'<button class="btn nxok" data-act="toggle" data-id="'+esc(e.id)+'">'+svg(IC2.done,20)+'Erledigt</button>':'')+'</div></section>';
}""")
rep("""  else if(a==='later-all'){""","""  else if(a==='vo-open'){ S.voMin=false; render(); window.scrollTo(0,0); }
  else if(a==='vo-min'){ S.voMin=true; render(); }
  else if(a==='later-all'){""")
# Karte «Als Nächstes» auf der Startseite
rep("+(S.units.length?'<div class=\"qrow nd-only\">'","+(S.units.length?nextCard():'')+(S.units.length?'<div class=\"qrow nd-only\">'")
# Manifest und Service Worker
rep('<link rel="manifest" href="manifest.webmanifest">','<link rel="manifest" href="manifest.webmanifest">')
s=s.replace("</style><title>","/*ALPCSS*/</style><title>",1)
s=s.replace("/*ALPCSS*/",open(os.path.join(ROOT,'tools','neu-design.css')).read(),1)
open(os.path.join(ROOT,'neu','index.html'),'w').write(s)
print('teil2 ok')
