/* Zeichnet das App-Symbol. Aufruf: node tools/icons.js (braucht Playwright) */
const { chromium } = require('playwright'), path = require('path'), { chalet, torch } = require('../www/art.js');
(async () => {
  const b = await chromium.launch();
  const back = '<svg viewBox="0 0 100 100" style="position:absolute;inset:0;width:100%;height:100%"><path fill="#1b2456" d="M0 0H100V100H0Z"/><g fill="#fff"><circle cx="22" cy="24" r="1"/><circle cx="40" cy="14" r=".8"/><circle cx="56" cy="22" r="1.100"/><circle cx="84" cy="40" r=".9"/><circle cx="12" cy="42" r=".8"/></g><path d="M0 66L28 36 50 60 72 40 100 66V80H0Z" fill="#3b4a8f"/><path d="M28 36L37 46 30 45 24 48 20 45ZM72 40L82 49 74 48 66 46Z" fill="#dbe4ff"/><path d="M0 66q50-14 100 0V100H0Z" fill="#6072c0"/><radialGradient id="g"><stop stop-color="#ffc24d" stop-opacity=".95"/><stop offset="1" stop-color="#ff9d2e" stop-opacity="0"/></radialGradient><circle cx="54" cy="52" r="42" fill="url(#g)"/></svg>';
  const front = k => `<div style="position:absolute;inset:0;transform:scale(${k})"><div style="position:absolute;width:62%;left:6%;top:27%">${chalet(null, true)}</div><div style="position:absolute;width:56%;left:46%;top:36%">${torch()}</div></div>`;
  await Promise.all([['icon', 192, `<div style="position:absolute;inset:4%;border-radius:22%;overflow:hidden">${back}${front(.92)}</div>`], ['icon_back', 432, back], ['icon_front', 432, front(.62)]].map(async ([name, size, html]) => {
    const p = await b.newPage({ viewport: { width: size, height: size } });
    await p.setContent(`<style>.torch{display:block;position:relative;aspect-ratio:1}.torch svg{position:absolute;inset:0;width:100%;overflow:visible}</style><body style="margin:0;background:transparent">${html}</body>`);
    await p.screenshot({ path: path.join(__dirname, `../android/res/mipmap-xxxhdpi/${name}.png`), omitBackground: true });
  }));
  await b.close();
})();
