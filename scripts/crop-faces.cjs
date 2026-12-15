'use strict';
/* Rebuild the face bank.

   Each studio portrait is cut to the same 420x560 bust: the head sits at a fixed
   place in every frame - hair top 6% down, chin at 62% - so a strip of faces
   reads as one set of photographs instead of ten different crops.

   The head is measured by hand, not detected. The portraits are lit low-key
   against near-black backgrounds, so a brightness silhouette loses the top of
   dark hair and the shoulders merge into the background; measured crops drifted
   by up to 20% of the frame and cut foreheads and chins. Ten faces do not need a
   detector, they need ten numbers. Add a row to RECIPE when you add a face.

   Coordinates are fractions of the source image: top = hair line, chin = jaw,
   cx = middle of the head. The crop is the widest 3:4 window that holds the head
   at HEAD_RATIO of its height, clamped to the source - a portrait shot tight has
   no more room to give, and the head window in frames.json keeps its thumbnail
   honest either way. */
const fs = require('node:fs');
const path = require('node:path');
const { ensure } = require('./browser.cjs');

const HEAD_RATIO = 0.56;   // head height as a share of the frame
const HEAD_TOP = 0.06;     // hair line as a share of the frame
const RECIPE = {
  f1: { top: 0.065, chin: 0.620, cx: 0.450 },
  f2: { top: 0.050, chin: 0.575, cx: 0.440 },
  f3: { top: 0.070, chin: 0.570, cx: 0.500 },
  f4: { top: 0.040, chin: 0.620, cx: 0.465 },
  m1: { top: 0.070, chin: 0.620, cx: 0.500 },
  m2: { top: 0.030, chin: 0.592, cx: 0.460 },
  m3: { top: 0.030, chin: 0.570, cx: 0.470 },
  m4: { top: 0.040, chin: 0.690, cx: 0.520 },
  m5: { top: 0.050, chin: 0.710, cx: 0.450 },
  m6: { top: 0.040, chin: 0.610, cx: 0.480 }
};

const dir = path.join(__dirname, '..', 'src', 'media', 'faces', 'source');
const out = path.join(__dirname, '..', 'src', 'media', 'faces');
const names = fs.readdirSync(dir).filter(f => /\.jpg$/.test(f)).sort();
const payload = names.map(n => ({
  n,
  id: n.replace(/\.jpg$/, ''),
  src: 'data:image/jpeg;base64,' + fs.readFileSync(path.join(dir, n)).toString('base64')
}));

(async () => {
  const { executablePath, env, modules } = ensure();
  const { chromium } = require(path.join(modules, 'playwright-core'));
  const b = await chromium.launch({ executablePath, env, args: ['--no-sandbox'] });
  const page = await b.newPage({ viewport: { width: 1200, height: 900 } });
  fs.writeFileSync('/tmp/crop.html', '<!doctype html><meta charset=utf-8><body></body>');
  await page.goto('file:///tmp/crop.html');
  const result = await page.evaluate(async ({ items, recipe, HEAD_RATIO, HEAD_TOP }) => {
    const out = [];
    for (const { n, id, src } of items) {
      const img = new Image();
      img.src = src;
      await img.decode();
      const r = recipe[id];
      const W = img.naturalWidth, H = img.naturalHeight;
      const headH = (r.chin - r.top) * H;
      // tallest 3:4 window that shows the head at HEAD_RATIO, inside the source
      let cropH = Math.min(headH / HEAD_RATIO, H);
      let cropW = cropH * 0.75;
      if (cropW > W) { cropW = W; cropH = cropW / 0.75; }
      const cx = r.cx * W;
      const x0 = Math.max(0, Math.min(W - cropW, cx - cropW / 2));
      const y0 = Math.max(0, Math.min(H - cropH, r.top * H - HEAD_TOP * cropH));
      const cv = document.createElement('canvas');
      cv.width = 420; cv.height = 560;
      cv.getContext('2d').drawImage(img, x0, y0, cropW, cropH, 0, 0, 420, 560);
      // where the head landed in the 420x560 frame
      const k = 420 / cropW;
      const headTop = (r.top * H - y0) * k;
      const headHpx = headH * k;
      const headCx = (cx - x0) * k;
      const side = Math.min(420, headHpx * 1.26);
      const fw = Math.max(0, Math.min(420 - side, headCx - side / 2));
      const fy = Math.max(0, Math.min(560 - side, headTop - side * 0.055));
      out.push({
        n, id, w: W, h: H,
        box: [Math.round(x0), Math.round(y0), Math.round(cropW), Math.round(cropH)],
        head: [Math.round(fw), Math.round(fy), Math.round(side)],
        headTop: Math.round(headTop), headH: Math.round(headHpx), headRatio: +(headH / cropH).toFixed(3),
        jpg: cv.toDataURL('image/jpeg', 0.82)
      });
    }
    return out;
  }, { items: payload, recipe: RECIPE, HEAD_RATIO, HEAD_TOP });

  let bytes = 0;
  for (const r of result) {
    const buf = Buffer.from(r.jpg.split(',')[1], 'base64');
    fs.writeFileSync(path.join(out, r.n), buf);
    bytes += buf.length;
  }
  /* frame: the square a thumbnail crops to; head: how much of the frame the head fills. The
     create screen uses the second number to show every face at the same size on screen. */
  fs.writeFileSync(path.join(out, 'frames.json'),
    JSON.stringify(Object.fromEntries(result.map(r => [r.id, { frame: r.head, head: r.headRatio }]))) + '\n');

  const sheet = result.map(r => `<figure><img src="${r.jpg}"><figcaption>${r.id} · head ${r.head.join(' ')} · ${Math.round(r.headRatio * 100)}%</figcaption></figure>`).join('');
  fs.writeFileSync('/tmp/crop-sheet.html', `<!doctype html><meta charset=utf-8><style>body{margin:0;background:#0a0a0a;color:#ccc;font:10px system-ui;display:grid;grid-template-columns:repeat(5,1fr);gap:6px;padding:6px}img{width:100%;display:block}figure{margin:0}figcaption{padding:2px 0}</style>${sheet}`);
  await page.goto('file:///tmp/crop-sheet.html');
  await page.waitForTimeout(400);
  await page.screenshot({ path: '/tmp/crop-sheet.png', fullPage: true });
  await b.close();
  console.log(`wrote ${result.length} faces, ${(bytes / 1024).toFixed(0)}KB`);
  console.log(result.map(r => `${r.id} src=${r.w}x${r.h} box=${r.box.join(',')} head=${r.head.join(',')} ratio=${r.headRatio}`).join('\n'));
})();
