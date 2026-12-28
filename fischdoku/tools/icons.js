/* Zeichnet das App-Symbol. Aufruf: node tools/icons.js (braucht Playwright) */
const { chromium } = require('playwright'), path = require('path'), { fishSvg } = require('../www/fish.js');
(async () => {
  const b = await chromium.launch(), p = await b.newPage();
  const tiles = '<div style="position:absolute;inset:0;background:conic-gradient(#ffdd55 25%,#5b9bee 0 50%,#f0706a 0 75%,#69c46d 0)"></div><div style="position:absolute;inset:0;background:linear-gradient(#0c2c44,#0c2c44) 50%/1.6% 100% no-repeat,linear-gradient(#0c2c44,#0c2c44) 50%/100% 1.6% no-repeat"></div>';
  const fish = w => `<div style="position:absolute;inset:${(100 - w) / 2}%">${fishSvg(0)}</div>`;
  for (const [name, size, html] of [['icon', 192, `<div style="position:absolute;inset:4%;border-radius:22%;overflow:hidden">${tiles}${fish(84)}</div>`], ['icon_back', 432, tiles], ['icon_front', 432, fish(58)]]) {
    await p.setViewportSize({ width: size, height: size });
    await p.setContent(`<body style="margin:0;background:transparent">${html}</body>`);
    await p.screenshot({ path: path.join(__dirname, `../android/res/mipmap-xxxhdpi/${name}.png`), omitBackground: true });
  }
  await b.close();
})();
