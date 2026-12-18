const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const sources = fs.readdirSync(path.resolve('src'))
  .filter(name => name.endsWith('.js') || name.endsWith('.html'))
  .map(name => path.resolve('src', name));

test('game disclosures render expanded by default, except secondary checks and work histories', () => {
  for (const file of [...sources, path.resolve('index.html')]) {
    const text = fs.readFileSync(file, 'utf8');
    for (const match of text.matchAll(/<details\b[^>]*>/g)) {
      // Match Centre shows flagged checks first; the remaining checks stay one tap away.
      if (['<details class="match-prep-other">','<details class="tg-history">','<details class="brm-earlier-reviews">','<details class="brm-recent-assignments">','<details class="sd-unlinked">','<details class="sd-squad-tier">','<details class="sd-room-notes">','<details class="dvx-review">','<details class="dvx-reports">','<details class="reg-rules">','<details class="reg-followup">','<details class="reg-history">','<details class="reg-strips">'].includes(match[0])) continue;
      assert.match(match[0], /(?:^|\s)open(?:\s|>)/, `${path.basename(file)} has a collapsed disclosure: ${match[0]}`);
    }
    assert.doesNotMatch(text, /i-arrow|hc-i-chevron|[\u2190-\u21ff‹›➜➤⟶▶▸►⮕]/, `${path.basename(file)} contains a directional arrow icon`);
  }
});
