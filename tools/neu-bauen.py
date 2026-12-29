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
    try{ for(var k=0;k<L.length;k++){ var key=L.key(k); if(key&&key.indexOf('stwg-')===0&&!SHARED_LS[key]&&key!=='stwg-design'&&key!=='stwg-accent'&&key!=='stwg-theme') L.setItem('neu:'+key,L.getItem(key)); } }catch(e){}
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
rep("  if(mt) mt.setAttribute('content',c);\n}","  if(mt) mt.setAttribute('content',c);\n}\nfunction openLookNeu(){ var t=lookGet('theme','light'); var o=function(v,l){ return '<button class=\"lkb'+(v===t?' on':'')+'\" data-act=\"look-t\" data-id=\"'+v+'\">'+l+'</button>'; };\n  sheet('Design','<div class=\"lkg\"><b>Hell oder dunkel</b><div class=\"lkr\">'+o('','Automatisch')+o('light','Hell (Papier)')+o('dark','Dunkel (Nacht)')+'</div><p class=\"hint\">Standard ist «Hell», gut lesbar draussen. «Automatisch» folgt der Einstellung des Handys.</p></div>'); }")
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
# ===== Reiter in der Liegenschaft =====
rep("  var bits=[]; if(u.houses","  if(APP_NEU) return h+unitTabs(u,all);\n  var bits=[]; if(u.houses")
rep("  else if(a==='open-unit'){ S.nav='units'; S.unitId=id;","  else if(a==='utab'){ S.utab=k; render(); }\n  else if(a==='qa'){ var fa=$('#f_area'); if(fa) fa.value=el.getAttribute('data-v'); el.parentNode.querySelectorAll('.qchip').forEach(function(c){ c.classList.toggle('on',c===el); }); }\n  else if(a==='qsev'){ var fs=$('#f_sev'); if(fs) fs.value=id; el.parentNode.querySelectorAll('button').forEach(function(c){ c.classList.toggle('on',c===el); }); }\n  else if(a==='open-unit'){ if(S.unitId!==id) S.utab='over'; S.nav='units'; S.unitId=id;")
rep("function unitView(u){",r"""var UTABS=[['over','Übersicht'],['work','Arbeit',['task','damage','appointment','log']],['tech','Technik',['asset','meter','key','contract']],['people','Personen',['contact','owner','space']],['money','Geld',['expense','invoice']]];
function utabBadge(id,u,all){
  var due=dueItems(u.id);
  if(id==='work') return due.filter(function(x){ return x.n<0 && (x.e.kind==='task'||x.e.kind==='appointment'); }).length + all.filter(function(e){ return e.kind==='damage' && isOpen(e) && e.sev==='Hoch'; }).length;
  if(id==='tech') return due.filter(function(x){ return x.n<0 && (x.e.kind==='asset'||x.e.kind==='contract'); }).length;
  return 0;
}
function ublkSort(k,list){
  var K=KINDS[k];
  return list.slice().sort(function(a,b){
    var oa=isOpen(a)?0:1, ob=isOpen(b)?0:1; if(oa!==ob) return oa-ob;
    if(k==='contact'){ var na=a.cat==='Notfall'?0:1, nb=b.cat==='Notfall'?0:1; if(na!==nb) return na-nb; }
    var da=eDate(a), d2=eDate(b); if(da===d2) return String(a.title).localeCompare(String(b.title),'de'); if(!da) return 1; if(!d2) return -1;
    return K.desc?(da<d2?1:-1):(da<d2?-1:1);
  });
}
function ublk(k,all){
  var list=all.filter(function(e){ return e.kind===k; }), inf=secInfo(k,list);
  if(k==='task'||k==='damage'||k==='appointment') list=list.filter(isOpen);
  list=ublkSort(k,list);
  return '<section class="ublk k-'+k+'"><header>'+kindTile(k)+'<button class="ubt" data-act="open-sec" data-k="'+k+'"><b>'+KINDS[k].label+'</b><small'+(inf[2]?' class="late"':'')+'>'+esc(inf[1])+'</small></button>'+
    '<button class="ubadd" data-act="quick-k" data-k="'+k+'" aria-label="'+esc(KINDS[k].one)+' erfassen">+</button></header>'+
    (list.length?'<div class="list">'+list.slice(0,3).map(function(e){ return entryHTML(e,false); }).join('')+'</div>'+(list.length>3||all.filter(function(e){ return e.kind===k; }).length>list.length?'<button class="ubmore" data-act="open-sec" data-k="'+k+'">Alle '+KINDS[k].label+' ('+all.filter(function(e){ return e.kind===k; }).length+')</button>':''):'')+'</section>';
}
function unitTabs(u,all){
  var t=S.utab||'over', tab=UTABS.filter(function(x){ return x[0]===t; })[0]||UTABS[0];
  var h='<nav class="utabs" role="tablist" aria-label="Bereiche">'+UTABS.map(function(x){ var n=utabBadge(x[0],u,all); return '<button role="tab" data-act="utab" data-k="'+x[0]+'" aria-selected="'+(x[0]===tab[0])+'">'+x[1]+(n?'<i>'+n+'</i>':'')+'</button>'; }).join('')+'</nav><div class="utab">';
  if(tab[0]==='over'){
    var dm=all.filter(function(e){ return e.kind==='damage' && isOpen(e); }).sort(function(a,b){ var r={Hoch:0,Mittel:1,Gering:2}; return (r[a.sev]||1)-(r[b.sev]||1); });
    dm.slice(0,3).forEach(function(e){ h+='<button class="udmg'+(e.sev==='Hoch'?' hi':'')+'" data-act="open-entry" data-id="'+esc(e.id)+'">'+svg(ICON.damage,22)+'<span><b>'+esc(e.title)+'</b><small>'+esc([e.sev==='Hoch'?'Dringend':e.sev==='Gering'?'Kann warten':'',e.area,e.status,e.firm].filter(Boolean).join(' · '))+'</small></span></button>'; });
    var due=dueItems(u.id).filter(function(x){ return x.n<=7; });
    h+='<section class="panel"><h2 class="ph2">Diese Woche'+(due.length?'<i>'+due.length+'</i>':'')+'</h2>'+(due.length?due.slice(0,6).map(function(x){ return dueRow(x,false); }).join(''):'<p class="hint" style="padding:0 16px 14px">Diese Woche ist hier nichts fällig.</p>')+'</section>';
    var g=[], ms={};
    all.forEach(function(e){ if(e.kind==='meter'&&e.title){ var key=String(e.title).trim()+'|'+(e.house||''); if(!ms[key]||String(e.date)>String(ms[key].date)) ms[key]=e; } });
    Object.keys(ms).slice(0,2).forEach(function(key){ var m=ms[key], hn=m.house?houseOf(u,m.house):''; g.push('<button class="uglance" data-act="open-entry" data-id="'+esc(m.id)+'">'+svg(ICON.meter,22)+'<span><b>'+esc(m.title)+' '+hrs(m.value)+(m.unit_?' '+esc(m.unit_):'')+'</b><small>'+esc((hn?hn+' · ':'')+fmtDate(m.date))+'</small></span></button>'); });
    var sos=all.filter(function(e){ return e.kind==='contact' && (e.cat==='Notfall'||e.phone2) && (e.phone2||e.phone); });
    sos.slice(0,2).forEach(function(e){ g.push('<a class="uglance sos" href="'+esc(telHref(e.phone2||e.phone))+'">'+svg(ICON.contact,22)+'<span><b>Notfall</b><small>'+esc(e.title)+'</small></span></a>'); });
    var ks=all.filter(function(e){ return e.kind==='key'; }); if(ks.length) g.push('<button class="uglance" data-act="open-sec" data-k="key">'+svg(ICON.key,22)+'<span><b>'+ks.length+' Schlüssel</b><small>'+ks.filter(function(e){ return e.status==='Ausgegeben'; }).length+' ausgegeben</small></span></button>');
    if(g.length) h+='<div class="grp">Auf einen Blick</div><div class="uglances">'+g.join('')+'</div>';
    var bits=[]; if(u.houses&&u.houses.length) bits.push(u.houses.map(function(x){ return x.name; }).join(', ')); if(u.count) bits.push(u.count+' Wohnungen'); if(u.contact) bits.push(u.contact);
    if(bits.length||u.notes) h+='<div class="info">'+(bits.length?'<div class="meta">'+bits.map(function(b){ return '<span>'+esc(b)+'</span>'; }).join('')+'</div>':'')+(u.notes?'<div class="nt">'+esc(u.notes)+'</div>':'')+'</div>';
    h+='<div class="tools"><button data-act="round-open" data-id="'+esc(u.id)+'">'+svg(IC2.round,22)+'Rundgang</button><button data-act="month-open" data-id="'+esc(u.id)+'">'+svg(ICON.log,22)+'Rapport</button><button data-act="cost-open" data-id="'+esc(u.id)+'">'+svg(IC2.coin,22)+'Kosten</button><button data-act="inv-new" data-id="'+esc(u.id)+'">'+svg(ICON.invoice,22)+'Rechnung</button></div>';
  } else {
    if(tab[0]==='money'){
      var n=new Date(), ym=ymd().slice(0,7);
      h+='<div class="sum"><div class="stat"><b>'+hrs(sumHours(u.id,ym,''))+'</b><span>Std. '+MONTHS[n.getMonth()]+'</span></div><div class="stat"><b>'+all.filter(function(e){ return e.kind==='invoice' && isOpen(e); }).length+'</b><span>Rechnungen offen</span></div></div>'+
        '<div class="tools"><button data-act="month-open" data-id="'+esc(u.id)+'">'+svg(ICON.log,22)+'Rapport</button><button data-act="cost-open" data-id="'+esc(u.id)+'">'+svg(IC2.coin,22)+'Kosten</button><button data-act="inv-new" data-id="'+esc(u.id)+'">'+svg(ICON.invoice,22)+'Rechnung</button>'+(bxCfg().url?'<button data-act="bx-sync">'+svg(IC2.link,22)+'Abgleich</button>':'')+'</div>';
    }
    tab[2].forEach(function(k){ h+=ublk(k,all); });
  }
  return h+'</div>';
}
function unitView(u){""")
# ===== Schaden mit Foto zuerst =====
rep("""<div class="sheet" role="dialog" aria-modal="true" aria-label="'+esc(cfg.title)""","""<div class="sheet'+(cfg.cls?' '+cfg.cls:'')+'" role="dialog" aria-modal="true" aria-label="'+esc(cfg.title)""")
rep("openForm({adv:ADV, advOpen:!!e,","openForm({cls:(!e&&kk==='damage')?'dmgnew':'', adv:ADV, advOpen:!!e,")
rep("damage:['verw','insured','firm','cost','hours','wdate','rep']","damage:(e?[]:['date','status']).concat(['verw','insured','firm','cost','hours','wdate','rep'])")
rep("      if(opts.after) opts.after(pre);","      if(opts.after) opts.after(pre,id,body);")
rep("""  quickChips(kk,unitId,!e);
}""","""  quickChips(kk,unitId,!e);
  if(!e && kk==='damage') dmgEnhance(unitId,opts);
}
function dmgEnhance(uid,opts){
  var u=unitById(uid), fa=$('#f_area'), fs=$('#f_sev');
  if(fa){
    var seen={}, list=[];
    S.entries.filter(function(x){ return x.kind==='damage' && x.unit===uid && x.area; }).sort(function(a,b){ return (b.created||0)-(a.created||0); }).forEach(function(x){ var v=String(x.area).trim(); if(v&&!seen[v.toLowerCase()]){ seen[v.toLowerCase()]=1; list.push(v); } });
    ['Treppenhaus','Keller','Tiefgarage','Lift','Waschküche','Aussen','Dach'].forEach(function(v){ if(!seen[v.toLowerCase()]){ seen[v.toLowerCase()]=1; list.push(v); } });
    fa.closest('.fld').insertAdjacentHTML('beforeend','<div class="qchips">'+list.slice(0,8).map(function(v){ return '<button type="button" class="qchip" data-act="qa" data-v="'+esc(v)+'">'+esc(v)+'</button>'; }).join('')+'</div>');
    var fl=fa.closest('.fld').querySelector('label'); if(fl) fl.textContent='Wo?';
  }
  if(fs){
    var w=fs.closest('.fld'); w.classList.add('sevfld');
    var cur=fs.value||'Mittel', lab=w.querySelector('label'); if(lab) lab.textContent='Wie dringend?';
    fs.insertAdjacentHTML('afterend','<div class="sevseg" role="group" aria-label="Dringlichkeit">'+[['Gering','Kann warten'],['Mittel','Bald'],['Hoch','Dringend']].map(function(o){ return '<button type="button" data-act="qsev" data-id="'+o[0]+'" class="'+(o[0]===cur?'on':'')+'">'+o[1]+'</button>'; }).join('')+'</div>');
  }
  var fl2=$('#modal .sheet > .fields');
  if(fl2) fl2.insertAdjacentHTML('afterend','<label class="sendt"><input type="checkbox" id="dmg-send">'+svg(IC2.chat,22)+'<span><b>Gleich der Verwaltung schicken</b><small>'+esc((u&&u.contact)?u.contact+' · ':'')+'WhatsApp, Mail … mit Foto</small></span><i class="sw" aria-hidden="true"></i></label>');
  var sb=$('#modal [data-act=m-save]'), cb=$('#dmg-send');
  if(cb&&sb) cb.addEventListener('change',function(){ sb.textContent=cb.checked?'Speichern & senden':'Speichern'; });
  var b0=opts.before, a0=opts.after;
  opts.before=function(){ return {send:!!(cb&&cb.checked), prev:b0?b0():null}; };
  opts.after=function(pre,id,body){
    if(a0) a0(pre&&pre.prev,id,body);
    if(pre&&pre.send){ var nb=Object.assign({},body,{verw:'Ja'}); saveDoc('entries',id,nb); shareDamage(Object.assign({id:id},nb)); }
  };
}""")
# ===== Startseite «Heute» wie im Entwurf =====
rep("function modeNote(){","function modeNote(){\n  if(APP_NEU && !S.homeNote) return '';")
rep("function todayView(){\n  var now=new Date();","function todayView(){\n  if(APP_NEU) return todayNeu();\n  var now=new Date();")
rep("function todayView(){",r"""function wxChip(){
  var w=S.wx; if(!w||!w.d||Date.now()-w.t>12*3600000) return '';
  var d=w.d, c=d.current, dy=d.daily, t=[];
  t.push(Math.round(c.temperature_2m)+'° '+(WXC[c.weather_code]||''));
  var sn=Math.max(dy.snowfall_sum[0]||0,dy.snowfall_sum[1]||0), mn=Math.min(dy.temperature_2m_min[0],dy.temperature_2m_min[1]);
  if(sn>=1) t.push(Math.round(sn)+' cm Schnee: räumen'); else if(mn<=0) t.push('Frost '+Math.round(mn)+'°: Glätte');
  return '<button class="wxchip" data-act="wx-open">'+svg('<path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9"/>',15)+esc(t.join(' · '))+'</button>';
}
function todayNeu(){
  var now=new Date();
  var h='<header class="thead"><div class="tdate">'+WDL[now.getDay()]+', '+now.getDate()+'. '+MONTHS[now.getMonth()]+'</div><div class="tgreet"><img src="../logo.png" alt=""><h1>'+greet()+'</h1>'+
    (S.units.length?'<button class="btn small" data-act="quick">+ Erfassen</button>':'')+'</div>'+wxChip()+'</header>';
  if(S.err) h+='<div class="note">Die Daten konnten nicht gelesen werden ('+esc(S.err)+'). Bitte Seite neu laden.</div>';
  if(!S.units.length) return h+welcomeHTML(false)+backupFooter();
  var all=dueItems(), late=all.filter(function(x){ return x.n<0; }), tod=all.filter(function(x){ return x.n===0; }),
      week=all.filter(function(x){ return x.n>0&&x.n<=7; }), later=all.filter(function(x){ return x.n>7; }), dm=openDamages();
  h+=nextCard();
  h+='<section class="tstats">'+
    '<button class="tst'+(late.length?' bad':'')+'" data-act="stat-go" data-k="late"><b>'+late.length+'</b><span>überfällig</span></button>'+
    '<button class="tst" data-act="stat-go" data-k="'+(late.length?'late':'week')+'"><b>'+tod.length+'</b><span>heute</span></button>'+
    '<button class="tst'+(dm.length?' warn':'')+'" data-act="stat-go" data-k="dmg"><b>'+dm.length+'</b><span>'+(dm.length===1?'Schaden':'Schäden')+' offen</span></button></section>';
  h+='<div class="tquick"><button data-act="quick-receipt">'+svg(IC2.receipt||ICON.expense,18)+'Quittung</button><button data-act="quick-k" data-k="invoice">'+svg(ICON.invoice,18)+'Rechnung</button><button data-act="quick-k" data-k="log">'+svg(ICON.log,18)+'Rapport</button></div>';
  // Heute: überfällig + heute, nach Liegenschaft
  var now2=late.concat(tod);
  var grp=function(title,g,items){
    if(!items.length) return '';
    var by={}, order=[];
    items.forEach(function(x){ if(!by[x.u.id]){ by[x.u.id]=[]; order.push(x.u); } by[x.u.id].push(x); });
    return '<section class="panel tgrp" data-g="'+g+'"><h2 class="tgh">'+title+'</h2>'+order.map(function(u){
      return '<button class="tuh" data-act="open-unit" data-id="'+esc(u.id)+'" style="--uc:'+unitColor(u)+'">'+crest(u,20)+'<b>'+esc(u.name)+'</b><i>'+by[u.id].length+'</i></button>'+by[u.id].map(function(x){ return tRow(x); }).join('');
    }).join('')+'</section>';
  };
  if(now2.length) h+=grp('Heute',late.length?'late':'today',now2);
  h+=grp(now2.length?'Diese Woche':'Diese Woche','week',week);
  if(!now2.length&&!week.length) h+='<section class="panel" data-g="week"><p class="hint" style="padding:16px">'+(funOn()?esc(CALML[dayIdx()%CALML.length]):'Nichts fällig. Alles im grünen Bereich.')+'</p></section>';
  if(dm.length) h+='<section class="panel tgrp" data-g="dmg"><h2 class="tgh">Offene Schäden</h2>'+dm.slice(0,8).map(function(e){ var u=unitById(e.unit), hn=e.house?houseOf(u,e.house):''; return '<div class="trow dmg'+(e.sev==='Hoch'?' hi':'')+'"><span class="tico">'+svg(ICON.damage,19)+'</span><button class="dmain" data-act="open-entry" data-id="'+esc(e.id)+'"><b>'+esc(e.title)+'</b><small>'+esc([e.sev==='Hoch'?'Dringend':'',S.units.length>1&&u?u.name:'',hn,e.area,e.status||'Gemeldet'].filter(Boolean).join(' · '))+'</small></button>'+checkBtn(e,false)+'</div>'; }).join('')+'</section>';
  h+=monthCloseCard();
  if(later.length) h+=grp('Demnächst','later',later.slice(0,S.allLater?20:4))+(later.length>4?'<div class="maphide"><button class="linkbtn" data-act="later-all">'+(S.allLater?'Weniger anzeigen':'Alle '+Math.min(later.length,20)+' anzeigen')+'</button></div>':'');
  S.homeNote=true; var bn=modeNote(); S.homeNote=false;
  if(bn) h+=bn;
  h+=mapHidden()?'':mapPanel()+'<div class="maphide"><button class="linkbtn" data-act="map-toggle">Karte ausblenden</button></div>';
  if(funOn()) h+=spruchCard();
  h+=backupFooter();
  if(mapHidden()) h+='<div class="maphide"><button class="linkbtn" data-act="map-toggle">Karte der Liegenschaften zeigen</button></div>';
  return h;
}
function tRow(x){
  var e=x.e, k=e.kind, hn=e.house?houseOf(x.u,e.house):'', sub=[];
  sub.push(x.n<0?'seit '+(-x.n)+(x.n===-1?' Tag':' Tagen')+' fällig':x.n===0?'heute'+(e.time?' · '+e.time+' Uhr':''):fmtDate(x.d).slice(0,6)+' · '+relShort(x.n));
  if(k==='contract') sub.push('Vertrag läuft ab'); else if(k==='asset') sub.push('Wartung'); else if(k==='appointment') sub.push('Termin');
  if(hn) sub.push(hn); if(k==='task'&&STEP[e.repeat]) sub.push(e.repeat.toLowerCase());
  return '<div class="trow'+(x.n<0?' late':'')+'">'+(k==='task'?checkBtn(e,false):'<span class="tico">'+svg(ICON[k]||ICON.task,18)+'</span>')+'<button class="dmain" data-act="open-entry" data-id="'+esc(e.id)+'"><b>'+esc(e.title)+'</b><small>'+esc(sub.join(' · '))+'</small></button></div>';
}
function todayView(){""")
rep("  else if(a==='utab'){","  else if(a==='wx-open'){ var wc=weatherCard(); if(wc) sheet('Wetter',wc); }\n  else if(a==='utab'){")
# ===== Neubau der übrigen Bildschirme =====
# Objekte
rep("function unitsView(){\n","function unitsView(){\n  if(APP_NEU) return unitsNeu();\n")
rep("function unitsView(){",r"""function unitsNeu(){
  var h='<header class="phead"><h1>Objekte</h1><button class="btn small" data-act="new-unit">+ Neu</button></header>'+
    (repHiddenCount()?'<div class="mapnote"><span class="hint">Vertretung ist ausgeblendet ('+repHiddenCount()+').</span><button class="btn small" data-act="rep-show">Wieder anzeigen</button></div>':'');
  if(S.uf==='rep'&&!S.units.some(isRep)) S.uf='';
  if(!S.units.length) return h+'<div class="empty"><p>Noch keine Liegenschaft erfasst.</p><div class="actions"><button class="btn primary" data-act="new-unit">Erste STWG anlegen</button><button class="btn" data-act="load-example">Beispiel ansehen</button></div></div>';
  if(S.units.some(isRep)) h+='<div class="chiprow">'+[['','Alle'],['mine','Meine'],['rep','Vertretung']].map(function(f){ return '<button class="chipb'+((S.uf||'')===f[0]?' on':'')+'" data-act="ufilter" data-id="'+f[0]+'">'+f[1]+'</button>'; }).join('')+'<button class="chipb ghost" data-act="rep-hide">Vertretung ausblenden</button></div>';
  h+='<div class="ulist">';
  S.units.slice().sort(function(a,b){ return String(a.name).localeCompare(String(b.name),'de'); }).filter(function(u){ return !S.uf||(S.uf==='rep'?isRep(u):!isRep(u)); }).forEach(function(u){
    var due=dueItems(u.id), late=due.filter(function(x){ return x.n<0; }).length, td=due.filter(function(x){ return x.n===0; }).length, wk=due.filter(function(x){ return x.n>0&&x.n<=7; }).length, dm=openDamages(u.id).length;
    var st=[]; if(late) st.push('<span class="sb">'+late+' überfällig</span>'); if(dm) st.push('<span class="sw">'+dm+(dm===1?' Schaden':' Schäden')+'</span>'); if(td) st.push('<span>'+td+' heute</span>'); if(wk) st.push('<span>'+wk+' diese Woche</span>');
    if(!st.length) st.push('<span class="sg">Alles im Griff</span>');
    h+='<div class="ucard" style="--uc:'+unitColor(u)+'"><button class="ucm" data-act="open-unit" data-id="'+esc(u.id)+'">'+crest(u,42)+'<span class="uct"><b>'+esc(u.name)+(isRep(u)?' <em class="vtag">Vertretung</em>':'')+'</b><small>'+esc([u.addr,(u.houses&&u.houses.length)?u.houses.map(function(x){ return x.name; }).join(', '):''].filter(Boolean).join(' · '))+'</small><span class="ucs">'+st.join('')+'</span></span><i class="chev" aria-hidden="true">›</i></button>'+cleanBtn(u)+'</div>';
  });
  return h+'</div>';
}
function unitsView(){""")
# Suche
rep("function searchView(){\n","function searchView(){\n  if(APP_NEU) return '<header class=\"phead\"><h1>Suche</h1></header><div class=\"sbox\">'+svg(ICON.search,20)+'<input class=\"search\" id=\"q\" type=\"search\" autocomplete=\"off\" placeholder=\"Name, Firma, Anlage, Schaden …\" aria-label=\"Suchbegriff\" value=\"'+esc(S.q||'')+'\"></div><div id=\"qres\" class=\"qres\">'+searchResults()+'</div>';\n")
rep("""  return '<p class="hint">'+res.length+(res.length===1?' Treffer':' Treffer')+(res.length>60?', die ersten 60 werden angezeigt':'')+'</p><div class="list">'+res.slice(0,60).map(function(e){ return entryHTML(e,true); }).join('')+'</div>';""",
"""  if(APP_NEU){ var gk={}, ord=[]; res.slice(0,60).forEach(function(e){ if(!gk[e.kind]){ gk[e.kind]=[]; ord.push(e.kind); } gk[e.kind].push(e); });
    return '<p class="hint">'+res.length+' Treffer'+(res.length>60?', die ersten 60 werden angezeigt':'')+'</p>'+ord.map(function(k){ return '<div class="grp">'+esc(KINDS[k].label)+' · '+gk[k].length+'</div><div class="list">'+gk[k].map(function(e){ return entryHTML(e,true); }).join('')+'</div>'; }).join(''); }
  return '<p class="hint">'+res.length+(res.length===1?' Treffer':' Treffer')+(res.length>60?', die ersten 60 werden angezeigt':'')+'</p><div class="list">'+res.slice(0,60).map(function(e){ return entryHTML(e,true); }).join('')+'</div>';""")
# Kalender: ruhiger Kopf und Vorschau der nächsten 14 Tage
rep("""  var h='<header class="top"><div><h1>Kalender</h1><p class="sub">Termine, Fälligkeiten, Wartungen und Vertragsenden</p></div>'+""",
"""  var h='<header class="top"><div><h1>Kalender</h1>'+(APP_NEU?'':'<p class="sub">Termine, Fälligkeiten, Wartungen und Vertragsenden</p>')+'</div>'+""")
rep("""  return h+'</section>';
}
function calGoto(s){""","""  h+='</section>';
  if(APP_NEU){
    var days=[], t0=new Date(); t0.setHours(0,0,0,0);
    for(var j=1;j<=14;j++){ var dd=new Date(t0.getTime()+j*864e5), ss=ymd(dd); if(ss!==c.sel&&(map[ss]||[]).length) days.push([dd,map[ss]]); }
    if(days.length) h+='<section class="panel agenda"><h2 class="tgh">Die nächsten 14 Tage</h2>'+days.map(function(d){ var dt=d[0];
      return '<div class="agd"><button class="agdt" data-act="cal-day" data-d="'+ymd(dt)+'"><b>'+dt.getDate()+'</b><span>'+WDL[dt.getDay()].slice(0,2)+'</span></button><div class="agl">'+d[1].map(function(x){
        return '<button class="agi" data-act="cal-item" data-id="'+esc(x.e.id)+'" style="--uc:'+unitColor(x.u)+'"><b>'+(x.k==='appointment'&&x.e.time?esc(x.e.time)+' · ':'')+esc(x.e.title)+'</b><small>'+KLAB[x.k]+' · '+esc(x.u.name)+'</small></button>'; }).join('')+'</div></div>'; }).join('')+'</section>';
  }
  return h;
}
function calGoto(s){""")
s=s.replace('<button class="btn small ghost" data-act="m-close">Schliessen</button>','<button class="btn small ghost xbtn" data-act="m-close" aria-label="Schliessen">'+"'+svg(IC2.x||'<path d=\"M6 6l12 12M18 6L6 18\"/>',22)+'"+'</button>')
rep("var r=document.documentElement, nd=ndOn(), t=lookGet('theme',''),","if(APP_NEU){ try{ if(!localStorage.getItem('stwg-lookv2')){ localStorage.removeItem('stwg-theme'); localStorage.setItem('stwg-lookv2','1'); } }catch(e){} }\n  var r=document.documentElement, nd=ndOn(), t=lookGet('theme',APP_NEU?'light':''),")
# Manifest und Service Worker
rep('<link rel="manifest" href="manifest.webmanifest">','<link rel="manifest" href="manifest.webmanifest">')
s=s.replace("</style><title>","/*ALPCSS*/</style><title>",1)
s=s.replace("/*ALPCSS*/",open(os.path.join(ROOT,'tools','neu-design.css')).read(),1)
open(os.path.join(ROOT,'neu','index.html'),'w').write(s)
print('teil2 ok')
