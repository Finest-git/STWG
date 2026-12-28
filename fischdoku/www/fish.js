/* Zehn Fische als SVG. s: Umriss-Formen [Pfad, Farbe], d: Details darüber. */
const eye = (x, y, r = 6) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/><circle cx="${x + r * .2}" cy="${y}" r="${r * .62}" fill="#14283a"/><circle cx="${x + r * .4}" cy="${y - r * .3}" r="${r * .22}" fill="#fff"/>`;
const smile = (x, y, w = 7, c = '#14283a') => `<path d="M${x} ${y}q${w * .7} ${w * .6} ${w} -${w * .3}" fill="none" stroke="${c}" stroke-width="2.6" stroke-linecap="round"/>`;
const FISH = [
  { name: 'Clownfisch', s: [['M28 50C14 34 6 32 6 38 9 46 9 54 6 62 6 68 14 66 28 50Z', '#ff7a1a'], ['M42 28C48 12 66 14 70 28Z', '#ff7a1a'], ['M46 72C50 86 62 86 66 72Z', '#ff7a1a'], ['M20 50C32 20 78 18 94 50 78 82 32 80 20 50Z', '#ff8a2a']],
    d: '<path d="M66 26q9 24 0 48l-11 3q8-27 0-54zM39 30q6 20 0 40l-8-5q4-15 0-30z" fill="#fff" stroke="#14283a" stroke-width="1.8"/>' + eye(79, 44) + smile(80, 58) },
  { name: 'Doktorfisch', s: [['M26 50C16 34 8 26 5 30 10 44 10 56 5 70 8 74 16 66 26 50Z', '#ffd23c'], ['M20 50C30 16 74 14 94 50 74 86 30 84 20 50Z', '#2b6cf0']],
    d: '<path d="M24 47C38 24 62 22 78 36 60 32 50 40 46 50 56 62 66 62 72 58 58 74 36 68 24 53Z" fill="#12266b"/><path d="M52 52q10-7 14 2-6 8-14-2z" fill="#ffd23c"/>' + eye(80, 45) + smile(81, 58) },
  { name: 'Goldfisch', s: [['M34 50C22 22 6 16 4 26 12 38 10 46 2 52 10 58 14 66 6 78 12 86 26 74 34 50Z', '#ffb01f'], ['M44 32C46 14 62 10 74 28Z', '#ffb01f'], ['M50 72C46 84 54 90 66 74Z', '#ffb01f'], ['M28 50C38 24 80 20 94 50 80 80 38 76 28 50Z', '#ffc93d']],
    d: '<path d="M46 40q6 5 0 11M56 36q6 5 0 11M56 52q6 5 0 11M46 55q6 5 0 9M66 44q5 5 0 11" fill="none" stroke="#e98a00" stroke-width="2.6" stroke-linecap="round"/>' + eye(80, 45) + smile(81, 58) },
  { name: 'Kugelfisch', s: [['M22 52C12 40 5 40 5 46 8 52 8 56 5 62 6 68 14 64 22 52Z', '#e8a92c'], ['M30 24l-3-12 10 6 7-12 7 9 9-10 5 12 11-6-1 13 12 0-5 11 11 6-9 8 8 9-12 4 3 12-12-2-4 11-10-6-8 9-7-9-11 6-3-12-10-1Z', '#f0bd49'], ['M18 52a36 34 0 1 0 72 0a36 34 0 1 0-72 0Z', '#ffd566']],
    d: '<path d="M20 60a35 27 0 0 0 68 0q-34 12-68 0z" fill="#fff6dc"/><path d="M44 50q-12 0-14 10 12 4 14-10z" fill="#e8a92c"/><g fill="#c98412"><circle cx="38" cy="33" r="3.4"/><circle cx="50" cy="28" r="3"/><circle cx="29" cy="44" r="3"/></g>' + eye(70, 43, 8.5) + '<ellipse cx="84" cy="58" rx="4" ry="3.4" fill="#ff8f7a"/>' },
  { name: 'Kaiserfisch', s: [['M28 50C18 40 8 40 6 46L6 56C8 62 18 60 28 50Z', '#8b4be0'], ['M34 40C40 18 34 8 22 2 54 2 72 20 78 36Z', '#8b4be0'], ['M34 60C40 82 34 92 22 98 54 98 72 80 78 64Z', '#8b4be0'], ['M22 50C34 22 70 20 94 52 70 80 34 78 22 50Z', '#b57cf5']],
    d: '<path d="M44 29q8 21 0 42l9 3q8-24 0-48zM62 26q8 24 0 49l8-4q6-20 0-41z" fill="#ffe27a"/>' + eye(80, 47) + smile(80, 60, 6) },
  { name: 'Rochen', s: [['M44 62C34 78 22 72 8 92 26 88 42 88 54 68Z', '#5b7fa6'], ['M88 14C60 10 30 14 6 34 26 38 34 48 40 62 54 68 64 76 68 96 88 72 92 42 88 14Z', '#7aa3cc']],
    d: '<g fill="#d9ecff"><circle cx="46" cy="36" r="4.5"/><circle cx="60" cy="28" r="3.5"/><circle cx="52" cy="50" r="3.5"/><circle cx="72" cy="58" r="4.5"/><circle cx="63" cy="42" r="3"/></g>' + eye(72, 26, 6) + eye(80, 38, 6) + '<path d="M81 22q4 2 4 6" fill="none" stroke="#14283a" stroke-width="2.4" stroke-linecap="round"/>' },
  { name: 'Seepferdchen', s: [['M34 44C20 40 16 54 24 64 32 64 36 58 38 54Z', '#ff9db5'], ['M44 20C36 8 44 6 48 10 50 2 58 2 60 10 66 6 70 10 66 18Z', '#ff6f91'], ['M42 20C54 8 72 14 73 27L92 31C96 33 95 39 91 39L70 41C62 46 72 54 68 68 64 84 46 96 36 88 28 80 38 70 45 76 42 78 41 80 43 81 50 80 52 72 48 64 34 50 28 34 42 20Z', '#ff7f9f']],
    d: '<path d="M46 46l18 0M48 54l19 0M51 62l17 0M52 70l14 1" stroke="#ffd0dc" stroke-width="3.4" stroke-linecap="round"/>' + eye(62, 27, 6.5) },
  { name: 'Schwertfisch', s: [['M22 52C12 32 6 26 4 30 8 46 8 58 3 76 8 78 16 70 22 52Z', '#2f5f8f'], ['M34 42C36 22 46 12 54 12 52 24 60 32 68 38Z', '#2f5f8f'], ['M46 62C42 74 46 80 52 82 54 72 60 68 64 64Z', '#2f5f8f'], ['M16 52C32 34 58 32 74 44L99 47 76 55C60 70 34 68 16 52Z', '#3f7fbd']],
    d: '<path d="M19 53C36 66 60 66 76 55 58 58 38 58 19 53Z" fill="#dff1ff"/>' + eye(68, 46, 5.4) },
  { name: 'Hai', s: [['M20 50C12 30 6 22 2 24 8 40 8 54 4 70 10 72 16 64 20 50Z', '#6d8496'], ['M42 34C46 16 54 8 62 6 60 20 64 28 72 34Z', '#6d8496'], ['M44 66C38 78 34 84 30 88 46 88 58 78 62 68Z', '#6d8496'], ['M14 50C32 26 78 24 97 48 86 74 36 76 14 50Z', '#8aa3b5']],
    d: '<path d="M22 57C44 60 70 60 92 58 78 74 40 72 22 57Z" fill="#f2f8fb"/><path d="M70 58h20l-4 5-3-4-3 5-3-5-3 4z" fill="#fff" stroke="#14283a" stroke-width="1.8" stroke-linejoin="round"/><path d="M56 42q-4 6 0 12M50 42q-4 6 0 12" fill="none" stroke="#5a7081" stroke-width="2.6" stroke-linecap="round"/>' + eye(78, 45, 5.6) },
  { name: 'Anglerfisch', s: [['M22 56C12 42 5 42 4 48 8 54 8 60 4 66 6 72 14 68 22 56Z', '#5d3d8a'], ['M38 34C34 22 44 18 56 28Z', '#5d3d8a'], ['M88 14a8 8 0 1 0 .1 0Z', '#ffe95c'], ['M16 56C26 24 66 20 88 44L82 58 90 66C76 92 28 90 16 56Z', '#7a52b3']],
    d: '<path d="M58 28C60 6 80 6 86 18" fill="none" stroke="#5d3d8a" stroke-width="4" stroke-linecap="round"/><path d="M58 62q12 8 31 3-8 14-24 10z" fill="#2a1645"/><path d="M61 64l3 6 4-4 3 6 4-5 3 5 4-6" fill="none" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><path d="M40 56q-12 2-12 12 12 0 12-12z" fill="#5d3d8a"/>' + eye(68, 44, 8) }
];
function fishSvg(k, cls = '') {
  const f = FISH[k], body = f.s.map(([p, c]) => `<path d="${p}" fill="${c}"/>`).join('');
  return `<svg class="fish ${cls}" viewBox="-6 -6 112 112" aria-hidden="true"><g fill="#fff" stroke="#fff" stroke-width="9" stroke-linejoin="round">${f.s.map(([p]) => `<path d="${p}"/>`).join('')}</g>${body}${f.d}</svg>`;
}
if (typeof module !== 'undefined') module.exports = { FISH, fishSvg };
