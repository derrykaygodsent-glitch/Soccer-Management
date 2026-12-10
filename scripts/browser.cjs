/* A browser for this workspace, without a system package manager.

   Chromium itself cannot be fetched here: the Playwright CDN, Google's and Microsoft's
   CDNs and the Debian mirrors are all unreachable from this sandbox. But @sparticuz/chromium
   is published on npm, and it ships two things in one package: a Chromium binary, and the
   shared libraries that binary needs (libnspr4, libnss3 and friends) inside al2023.tar.br.
   Unpack both, point LD_LIBRARY_PATH at the libraries, and a real browser runs locally.

   node scripts/browser.cjs          prints the executable path
   node scripts/browser.cjs --json   prints {executablePath, env}

   Everything lands in .cache/browser, which is not committed and not snapshotted: run this
   again after a reset and it rebuilds in about fifteen seconds. */
'use strict';
const { execFileSync } = require('node:child_process');
const path = require('node:path');
const fs = require('node:fs');
const zlib = require('node:zlib');

const ROOT = path.join(__dirname, '..');
const DIR = path.join(ROOT, '.cache', 'browser');
const chromium = path.join(DIR, 'chromium');
const libDir = path.join(DIR, 'libs', 'lib');
const fontDir = path.join(DIR, 'fonts');
const PKG = '@sparticuz/chromium@131';

function sh(cmd, args, cwd = DIR) {
  return execFileSync(cmd, args, { cwd, stdio: ['ignore', 'pipe', 'pipe'] }).toString();
}

function unpack() {
  const bin = path.join(DIR, 'node_modules', '@sparticuz', 'chromium', 'bin');
  const brotli = name => zlib.brotliDecompressSync(fs.readFileSync(path.join(bin, name)));
  fs.writeFileSync(chromium, brotli('chromium.br'));
  fs.chmodSync(chromium, 0o755);
  fs.mkdirSync(path.join(DIR, 'libs'), { recursive: true });
  fs.mkdirSync(fontDir, { recursive: true });
  fs.writeFileSync(path.join(DIR, 'al2023.tar'), brotli('al2023.tar.br'));
  fs.writeFileSync(path.join(DIR, 'fonts.tar'), brotli('fonts.tar.br'));
  sh('tar', ['-xf', 'al2023.tar', '-C', 'libs']);
  sh('tar', ['-xf', 'fonts.tar', '-C', 'fonts']);
  for (const tar of ['al2023.tar', 'fonts.tar']) fs.rmSync(path.join(DIR, tar), { force: true });
}

function ensure() {
  if (!fs.existsSync(chromium) || !fs.existsSync(path.join(libDir, 'libnspr4.so'))) {
    fs.mkdirSync(DIR, { recursive: true });
    if (!fs.existsSync(path.join(DIR, 'package.json'))) {
      fs.writeFileSync(path.join(DIR, 'package.json'), JSON.stringify({ name: 'touchline-browser', private: true }));
    }
    sh('npm', ['install', '--no-audit', '--no-fund', '--loglevel', 'error', PKG, 'playwright-core@latest']);
    unpack();
  }
  return {
    executablePath: chromium,
    env: { LD_LIBRARY_PATH: libDir, FONTCONFIG_PATH: fontDir },
    modules: path.join(DIR, 'node_modules')
  };
}

module.exports = { ensure, DIR };

if (require.main === module) {
  const b = ensure();
  if (process.argv.includes('--json')) console.log(JSON.stringify({ executablePath: b.executablePath, env: b.env }));
  else console.log(b.executablePath);
}
