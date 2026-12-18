/* The offline worker must never be the reason a player sees an older build than the one
   that is live. These assertions are about that promise, not about implementation taste. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const template = fs.readFileSync(path.join(__dirname, '..', 'src', 'offline-worker.js'), 'utf8');

test('a navigation is answered from the network before the installed copy', () => {
  const handler = template.slice(template.indexOf("self.addEventListener('fetch'"));
  assert.match(handler, /try\{[\s\S]*?await fetch\(event\.request/,
    'the fetch handler must try the live server first');
  const networkAt = handler.indexOf('await fetch(event.request');
  const cacheAt = handler.indexOf('match(shell)');
  assert.ok(networkAt > -1 && cacheAt > networkAt,
    'the cached shell may only be read after the live request has been tried, as its fallback');
  assert.match(handler, /catch\{[\s\S]*?match\(shell\)/, 'a dead signal still falls back to the installed copy');
});

test('the shell cache carries the build, so a new deploy installs a new cache', () => {
  assert.match(template, /cacheName = prefix \+ '__BUILD__'/,
    'the cache name must be filled from the build hash at build time');
  const built = fs.readFileSync(path.join(__dirname, '..', 'offline-worker.js'), 'utf8');
  assert.doesNotMatch(built, /__BUILD__/, 'the published worker has the hash substituted');
  assert.match(built, /cacheName = prefix \+ '[0-9a-f]{20}'/);
});

test('only a complete game is cached, and only from this origin', () => {
  assert.match(template, /includes\('id="matchScreen"'\)/, 'a truncated download is not a shell');
  assert.match(template, /u\.origin!==self\.location\.origin/, 'cloud and third party calls are never intercepted');
});
