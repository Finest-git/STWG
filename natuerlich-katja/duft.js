// Öle: Text und Bewegungscharakter [Tempo, Dichte, Verwirbelung, Schärfe]
const OELE = {
  balance:      ['Balance',       'Den inneren Ruhepol finden',        [.35, 1.0, 1.3, .30]],
  lavendel:     ['Lavendel',      'Sanfte Entspannung',                [.28, 1.2, 1.7, .15]],
  teebaum:      ['Teebaumöl',     'Reinigung und Schutz',              [.55, 2.0, 1.2, .60]],
  onguard:      ['On Guard',      'Ihr Schutzschild',                  [.45, 1.4, 2.3, .55]],
  aromatouch:   ['AromaTouch',    'Berührung für Körper und Seele',    [.32, 1.1, 2.0, .25]],
  deepblue:     ['Deep Blue',     'Tiefe Erholung',                    [.22, .8, 2.2, .35]],
  orange:       ['Wild Orange',   'Lebensfreude pur',                  [.70, 1.3, 1.6, .45]],
  pfefferminze: ['Pfefferminze',  'Frischekick und Klarheit',          [.95, 2.2, 1.0, .85]],
};
const $ = s => document.querySelector(s), root = document.documentElement;
const ruhig = matchMedia('(prefers-reduced-motion: reduce)');
let aktiv = root.dataset.oil;

$('#reihe').innerHTML = Object.entries(OELE).map(([id, [name]]) =>
  `<label><input type="radio" name="oel" value="${id}"${id === aktiv ? ' checked' : ''}><i data-oil="${id}"></i><span>${name}</span></label>`).join('');

function waehle(id) {
  aktiv = root.dataset.oil = id;
  const [name, satz] = OELE[id];
  $('#oel-name').textContent = name;
  $('#oel-satz').textContent = satz;
  document.querySelectorAll('[data-oelname]').forEach(e => e.textContent = name);
  $(`#reihe input[value=${id}]`).checked = true;
  farben(id);
}
$('#reihe').addEventListener('change', e => waehle(e.target.value));
$('#ziehen').hidden = false;
$('#ziehen').addEventListener('click', () => {
  const rest = Object.keys(OELE).filter(k => k !== aktiv);
  waehle(rest[Math.random() * rest.length | 0]);
});

// Anfrage
document.querySelectorAll('[data-wahl]').forEach(a => a.addEventListener('click', () => { $('#behandlung').value = a.dataset.wahl; }));
$('#anfrage').addEventListener('submit', e => {
  e.preventDefault();
  const d = new FormData(e.target), b = d.get('Behandlung');
  const text = `Behandlung: ${b}\n${/Hände/.test(b) ? `Öl: ${OELE[aktiv][0]}\n` : ''}Name: ${d.get('Name')}\nErreichbar: ${d.get('Erreichbar')}\n\n${d.get('Nachricht')}`;
  location.href = `mailto:natuerlichkatja@gmail.com?subject=${encodeURIComponent('Anfrage: ' + b)}&body=${encodeURIComponent(text)}`;
  $('#form-info').textContent = 'Es hat sich kein E-Mail-Programm geöffnet? Rufen Sie einfach an: 076 375 33 15.';
});

// Duftschleier (WebGL, ohne Bibliothek)
const cv = $('#duft');
const gl = cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
let ziel, ist;
function farben(id) {
  const probe = $(`#reihe i[data-oil=${id}]`), st = getComputedStyle(probe);
  const rgb = v => { const h = st.getPropertyValue(v).trim(); return h[0] === '#'
    ? [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16) / 255)
    : h.match(/[\d.]+/g).slice(0, 3).map(x => x / 255); };
  ziel = [...rgb('--base'), ...rgb('--c2'), ...rgb('--c3'), ...OELE[id][2]];
  document.querySelector('meta[name=theme-color]').content = `rgb(${rgb('--base').map(x => x * 255 | 0)})`;
  if (!ist || ruhig.matches) ist = ziel.slice();
  if (ruhig.matches && zeichne) requestAnimationFrame(() => zeichne());
}
let zeichne;
farben(aktiv);

if (gl) {
  const FS = `precision mediump float;
uniform vec2 r,m;uniform float t,k;uniform vec3 a,b,c;uniform vec4 p;
float h(vec2 v){v=fract(v*vec2(.1031,.1130));v+=dot(v,v.yx+33.33);return fract((v.x+v.y)*v.x);}
float n(vec2 v){vec2 i=floor(v),f=fract(v);f=f*f*f*(f*(f*6.-15.)+10.);
return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float f(vec2 v){return n(v)*.6+n(v*2.03+7.1)*.28+n(v*4.1+3.7)*.12;}
void main(){
 vec2 u=gl_FragCoord.xy/r,q=(gl_FragCoord.xy-.5*r)/min(r.x,r.y)*p.y;
 vec2 d=(gl_FragCoord.xy-m*r)/min(r.x,r.y);
 q+=d*k*1.1*exp(-dot(d,d)*7.);
 q.y-=t*.25;
 vec2 w=vec2(f(q+vec2(0.,t*.2)),f(q+vec2(5.2,1.3-t*.15)));
 vec2 z=vec2(f(q+w*p.z*1.6+vec2(1.7,9.2)),f(q+w*p.z*1.6+vec2(8.3,2.8)));
 float s=f(q*vec2(1.3,.6)+z*p.z*1.5);
 float faden=1.-abs(2.*fract(s*3.+z.x)-1.);
 faden=pow(faden,mix(1.5,5.,p.w));
 float hell=smoothstep(.32,.72,s);
 vec3 col=mix(a,c,smoothstep(.35,.75,z.y)*.85);
 col=mix(col,b,hell*.65);
 col=mix(col,b,faden*(.3+.5*u.y));
 col+=(h(gl_FragCoord.xy+fract(t))-.5)*.018;
 gl_FragColor=vec4(col,1);}`;
  const sh = (typ, src) => { const s = gl.createShader(typ); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 v;void main(){gl_Position=vec4(v,0,1);}'));
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(pr);
  if (gl.getProgramParameter(pr, gl.LINK_STATUS)) {
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'v');
    gl.vertexAttribPointer(gl.getAttribLocation(pr, 'v'), 2, gl.FLOAT, false, 0, 0);
    const U = Object.fromEntries([...'rmtkabcp'].map(x => [x, gl.getUniformLocation(pr, x)]));
    let zeit = 12, letzte = 0, kraft = 0, mx = .7, my = .5, zx = .7, zy = .5, laeuft = false, sichtbar = true;
    const groesse = () => {
      // Weiche Schleier brauchen keine volle Auflösung: höchstens rund 400 000 Pixel
      const w = cv.clientWidth, h = cv.clientHeight, s = Math.min(1, Math.sqrt(4e5 / (w * h || 1)));
      cv.width = Math.max(1, w * s); cv.height = Math.max(1, h * s); gl.viewport(0, 0, cv.width, cv.height);
      if (!laeuft) zeichne();
    };
    zeichne = () => {
      gl.uniform2f(U.r, cv.width, cv.height); gl.uniform2f(U.m, mx, my);
      gl.uniform1f(U.t, zeit); gl.uniform1f(U.k, kraft);
      gl.uniform3fv(U.a, ist.slice(0, 3)); gl.uniform3fv(U.b, ist.slice(3, 6)); gl.uniform3fv(U.c, ist.slice(6, 9));
      gl.uniform4fv(U.p, ist.slice(9));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const bild = jetzt => {
      if (!sichtbar || document.hidden || ruhig.matches) { laeuft = false; return; }
      requestAnimationFrame(bild);
      if (jetzt - letzte < 30) return;              // rund 30 Bilder pro Sekunde reichen
      const dt = Math.min(.1, (jetzt - letzte) / 1000); letzte = jetzt;
      const g = 1 - Math.exp(-dt * 2.6);
      ist = ist.map((x, i) => x + (ziel[i] - x) * g);
      zeit += dt * ist[9]; kraft *= Math.exp(-dt * 1.2);
      mx += (zx - mx) * g * 2; my += (zy - my) * g * 2;
      zeichne();
    };
    const los = () => { if (!laeuft && !ruhig.matches) { laeuft = true; letzte = performance.now(); requestAnimationFrame(bild); } };
    $('.hero').addEventListener('pointermove', e => {
      const b = cv.getBoundingClientRect(); zx = (e.clientX - b.left) / b.width; zy = 1 - (e.clientY - b.top) / b.height;
      kraft = Math.min(1, kraft + .06);
    }, { passive: true });
    new IntersectionObserver(([e]) => { sichtbar = e.isIntersecting; if (sichtbar) los(); }).observe(cv);
    document.addEventListener('visibilitychange', los);
    ruhig.addEventListener('change', los);
    cv.addEventListener('webglcontextlost', () => cv.classList.remove('an'));
    new ResizeObserver(groesse).observe(cv);
    groesse(); cv.classList.add('an'); los();
  }
}
