const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { RecentFiles, limit } = require('../electron/recent.cjs');

function temporaryStore(t) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'mkd-recent-'));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  return path.join(directory, 'recent-files.json');
}

test('keeps the newest documents first, without duplicates, up to the limit', t => {
  const store = temporaryStore(t);
  const recent = new RecentFiles(store);
  const files = Array.from({ length: limit + 2 }, (_, index) => `/notes/${index}.md`);
  for (const file of files) recent.add(file);
  recent.add(files[limit]);
  assert.equal(recent.files.length, limit);
  assert.equal(recent.files[0], files[limit]);
  assert.equal(new Set(recent.files).size, limit);
  assert.ok(!recent.includes(files[0]));
  assert.deepEqual(new RecentFiles(store).files, recent.files);
  recent.remove(files[limit]);
  assert.ok(!new RecentFiles(store).includes(files[limit]));
});

test('an unreadable or tampered store starts an empty list instead of failing', t => {
  const store = temporaryStore(t);
  t.mock.method(console, 'warn', () => {});
  fs.writeFileSync(store, '{not json');
  assert.deepEqual(new RecentFiles(store).files, []);
  fs.writeFileSync(store, JSON.stringify({ files: ['/notes/a.md'] }));
  assert.deepEqual(new RecentFiles(store).files, []);
  fs.writeFileSync(store, JSON.stringify(['relative.md', 42, '/notes/a.md', '/notes/a.md']));
  assert.deepEqual(new RecentFiles(store).files, ['/notes/a.md']);
});
