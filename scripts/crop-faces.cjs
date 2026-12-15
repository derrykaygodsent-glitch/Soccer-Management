'use strict';
/* Rebuild the face bank: finds the head in each studio portrait (brightness silhouette, narrowest row above
   the shoulders is the neck) and cuts a 3:4 bust at 480x640, head height 62% of the frame. */
const fs = require('node:fs');
const path = require('node:path');
const { ensure } = require('./browser.cjs');

const dir = path.join(__dirname, '..', 'src', 'media', 'faces', 'source');
const names = fs.readdirSync(dir).filter(f => /\.jpg$/.test(f)).sort();
const payload = names.map(n => ({ n, src: 'data:image/jpeg;base64,' + fs.readFileSync(path.join(dir, n)).toString('base64') }));
fs.writeFileSync('/tmp/crop-in.json', JSON.stringify(payload));

const html = `<!doctype html><meta charset=utf-8><body><pre id="out">working</pre></body>`;
fs.writeFileSync('/tmp/crop.html', html);

(async () => {
  const { executablePath, env, modules } = ensure();
  const { chromium } = require(path.join(modules, 'playwright-core'));
  const b = await chromium.launch({ executablePath, env, args: ['--no-sandbox'] });
  const page = await b.newPage({ viewport: { width: 900, height: 900 } });
  await page.goto('file:///tmp/crop.html');
  const payloadJson = fs.readFileSync('/tmp/crop-in.json', 'utf8');
  const result = await page.evaluate(async (json) => {
    const items = JSON.parse(json);
    const out = [];
    for (const { n, src } of items) {
      const img = new Image();
      img.src = src;
      await img.decode();
      const SW = 220;
      const SC = SW / img.naturalWidth, SH = Math.round(img.naturalHeight * SC);
      const c = document.createElement('canvas'); c.width = SW; c.height = SH;
      const g = c.getContext('2d'); g.drawImage(img, 0, 0, SW, SH);
      const d = g.getImageData(0, 0, SW, SH).data;
      const lum = (x, y) => { const i = (y * SW + x) * 4; return 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]; };
      // silhouette rows
      const rows = [];
      for (let y = 0; y < SH; y++) {
        let lo = -1, hi = -1;
        for (let x = 0; x < SW; x++) if (lum(x, y) > 34) { if (lo < 0) lo = x; hi = x; }
        rows.push(lo < 0 ? null : { lo, hi, w: hi - lo + 1 });
      }
      let top = rows.findIndex(r => r && r.w > SW * 0.05);
      if (top < 0) top = 0;
      // neck: narrowest row in the upper 65% after the head has widened
      // a head is about one and a half times as tall as it is wide, hair included
      let headW = 0;
      const scanTo = Math.min(SH - 1, top + Math.round((SH - top) * 0.3));
      for (let y = top; y < scanTo; y++) { const r = rows[y]; if (r && r.w > headW) headW = r.w; }
      const FIX = { 'f4.jpg': { factor: 1.34, pad: 0.02 } }[n] || { factor: 1.5, pad: 0.06 };
      const headH = headW * FIX.factor;
      const neck = Math.round(top + headH);
      const headCx = (() => { const r = rows[Math.round(top + headH * 0.5)] || rows[widestAt]; return r ? (r.lo + r.hi) / 2 : SW / 2; })();
      // crop in source pixels: head is 62% of frame height, hair top 9% down
      const maxH = img.naturalHeight * 0.98;
      const cropH = Math.min(headH / 0.74 / SC, maxH);
      const cropW = cropH * 0.75;
      const cx = headCx / SC;
      const y0 = top / SC - FIX.pad * cropH;
      const x0 = cx - cropW / 2;
      const clampX = Math.max(0, Math.min(img.naturalWidth - cropW, x0));
      const clampY = Math.max(0, Math.min(img.naturalHeight - cropH, y0));
      const cv = document.createElement('canvas'); cv.width = 420; cv.height = 560;
      cv.getContext('2d').drawImage(img, clampX, clampY, cropW, cropH, 0, 0, 420, 560);
      out.push({ n, headW: Math.round(headW / SC), w: img.naturalWidth, h: img.naturalHeight, top: Math.round(top / SC), neck: Math.round(neck / SC), headH: Math.round(headH / SC), box: [Math.round(clampX), Math.round(clampY), Math.round(cropW), Math.round(cropH)], jpg: cv.toDataURL('image/jpeg', 0.8) });
    }
    return out;
  }, payloadJson);
  fs.writeFileSync('/tmp/crop-out.json', JSON.stringify(result));
  let bytes = 0;
  for (const r of result) {
    const buf = Buffer.from(r.jpg.split(',')[1], 'base64');
    fs.writeFileSync(path.join(__dirname, '..', 'src', 'media', 'faces', r.n), buf);
    bytes += buf.length;
  }
  console.log(`wrote ${result.length} faces, ${(bytes / 1024).toFixed(0)}KB`);
  // verification sheet
  const sheet = result.map(r => `<figure><img src="${r.jpg}"><figcaption>${r.n}<br>${r.box.join(',')}</figcaption></figure>`).join('');
  fs.writeFileSync('/tmp/crop-sheet.html', `<!doctype html><meta charset=utf-8><style>body{margin:0;background:#0a0a0a;color:#ccc;font:10px system-ui;display:grid;grid-template-columns:repeat(5,1fr);gap:6px;padding:6px}img{width:100%;display:block;border-radius:4px}figure{margin:0}</style>${sheet}`);
  await page.goto('file:///tmp/crop-sheet.html');
  await page.waitForTimeout(400);
  await page.screenshot({ path: '/tmp/crop-sheet.png', fullPage: true });
  await b.close();
  console.log(result.map(r => `${r.n} ${r.w}x${r.h} top=${r.top} chin=${r.neck} head=${r.headH} box=${r.box.join(',')}`).join('\n'));
})();
