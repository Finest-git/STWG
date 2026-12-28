/* Zeichnet das App-Symbol. Aufruf: node tools/icons.js (braucht Playwright) */
const { chromium } = require('playwright'), path = require('path'), { DEFS, trout } = require('../www/art.js');
(async () => {
  const b = await chromium.launch();
  const back = '<svg viewBox="0 0 100 100" style="position:absolute;inset:0"><path fill="#f6e3b4" d="M0 0H100V100H0Z"/><circle cx="66" cy="38" r="17" fill="#e8502f"/><path d="M0 62L38 26 60 54 76 44 100 62V80H0Z" fill="#7fa3b5"/><path d="M38 26L48 39 41 37 36 43 30 34Z" fill="#fffaf0"/><path d="M0 64H100V100H0Z" fill="#17527f"/><path d="M0 76q12-5 25 0t25 0 25 0 25 0V100H0Z" fill="#0a2b4c"/></svg>';
  const fish = w => `<div style="position:absolute;width:${w}%;left:${(100 - w) / 2}%;top:${50 - w / 4}%;transform:rotate(-24deg)">${trout()}</div>`;
  await Promise.all([['icon', 192, `<div style="position:absolute;inset:4%;border-radius:22%;overflow:hidden">${back}${fish(88)}</div>`], ['icon_back', 432, back], ['icon_front', 432, fish(60)]].map(async ([name, size, html]) => {
    const p = await b.newPage({ viewport: { width: size, height: size } });
    await p.setContent(`<body style="margin:0;background:transparent">${DEFS}${html}</body>`);
    await p.screenshot({ path: path.join(__dirname, `../android/res/mipmap-xxxhdpi/${name}.png`), omitBackground: true });
  }));
  await b.close();
})();
