/* Mannschaftsbilder aus den Porträts: node scripts/build_team_images.cjs II III IV V
   Nimmt alle laut data.js gemeldeten Spieler, für die ein Porträt in assets/spieler/ liegt.
   Ergebnis: assets/mannschaft-<nr>.png – danach nach .webp und -900.webp wandeln (PNG löschen). Braucht Playwright. */
const { chromium } = require('playwright'), path = require('path'), fs = require('fs');
const root = path.join(__dirname, '..');
global.window = {}; require(root + '/data.js'); require(root + '/assets/spieler/liste.js');
const D = window.GSC_DATA, P = window.GSC_PORTRAITS, NR = { I: 1, II: 2, III: 3, IV: 4, V: 5 }, W = 1600, H = 994;
const uri = (f, t) => `data:${t};base64,` + fs.readFileSync(root + '/assets/' + f).toString('base64');
function page(t) {
  const ps = t.players.filter(p => P[p.name]), n = ps.length, base = 128;
  const w = n > 6 ? 350 : n > 4 ? 380 : 470, gap = Math.min(385, (W - w * .97) / (n - 1)), mid = (n - 1) / 2;
  const at = i => W / 2 + (i - mid) * gap;
  const people = ps.map((p, i) => `<figure style="left:${at(i) - w / 2}px;width:${w}px;z-index:${20 - Math.round(Math.abs(i - mid))}"><img src="${uri('spieler/' + P[p.name] + '.webp', 'image/webp')}"></figure>`).join('');
  const label = (p, i) => { const [a, ...b] = p.name.split(' '); return `<b style="left:${at(i)}px">${a}<br>${b.join(' ')}</b>`; };
  return `<style>@font-face{font-family:A;src:url(${uri('display-regular.woff2', 'font/woff2')})}@font-face{font-family:I;src:url(${uri('inter-bold.woff2', 'font/woff2')})}
  *{box-sizing:border-box;margin:0}body{width:${W}px;height:${H}px;background:#236b4d;position:relative;overflow:hidden;font-family:I}
  svg{position:absolute;inset:0}h1{position:absolute;left:0;right:0;text-align:center;font:400 236px/1 A;color:#f2d549;top:34px;white-space:nowrap}
  h2{position:absolute;left:0;right:0;top:${n > 6 ? 306 : 288}px;text-align:center;font:400 54px/1 A;color:#f7f7ef}
  figure{position:absolute;bottom:${base}px;filter:drop-shadow(0 0 14px #0b241c99)}figure img{display:block;width:100%}
  footer{position:absolute;z-index:30;left:0;right:0;bottom:0;background:#123e30;color:#f7f7ef;height:${base}px}
  footer b{position:absolute;top:24px;transform:translateX(-50%);text-align:center;font:${n > 6 ? 27 : 29}px/1.35 I;white-space:nowrap}</style>
  <svg viewBox="0 0 ${W} ${H}" fill="none" stroke="#fff" stroke-opacity=".12" stroke-width="10"><path d="M-60 900 330 ${n > 4 ? 400 : 330}H1270L1660 900M800 ${n > 4 ? 400 : 330}V994"/></svg>
  <h1>${NR[t.id]}. MANNSCHAFT</h1>${n > 4 ? `<h2>${t.league.replace(' Herren', '')}</h2>` : ''}${people}<footer>${ps.map(label).join('')}</footer>`;
}
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: W, height: H } });
  for (const id of process.argv.slice(2)) {
    await p.setContent(page(D.teams.find(t => t.id === id))); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(200);
    await p.screenshot({ path: `${root}/assets/mannschaft-${NR[id]}.png` });
  }
  await b.close();
})();
