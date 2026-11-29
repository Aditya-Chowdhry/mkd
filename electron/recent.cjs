const fs = require('node:fs');
const path = require('node:path');

const limit = 6;

// Recently opened documents, newest first. Stored as a small JSON list in the
// app's user data folder so the list survives restarts.
class RecentFiles {
  constructor(store) {
    this.store = store;
    this.files = read(store);
  }
  includes(file) { return this.files.includes(file); }
  add(file) { this.#replace([file, ...this.files.filter(item => item !== file)].slice(0, limit)); }
  remove(file) { if (this.includes(file)) this.#replace(this.files.filter(item => item !== file)); }
  #replace(files) {
    this.files = files;
    // The list is tiny, so it is written synchronously: nothing is left pending
    // when the app quits right after a save. A torn write reads back as an empty
    // list, and a failed write only costs the list, never the document.
    try { fs.writeFileSync(this.store, JSON.stringify(files, null, 2)); }
    catch (error) {
      console.warn(JSON.stringify({ event: 'recent_files_write_failed', store: this.store, code: error.code, error: error.message }));
    }
  }
}
function read(store) {
  try {
    const files = JSON.parse(fs.readFileSync(store, 'utf8'));
    if (!Array.isArray(files)) throw new Error('Expected a list of file paths');
    return [...new Set(files.filter(file => typeof file === 'string' && path.isAbsolute(file)))].slice(0, limit);
  } catch (error) {
    if (error.code !== 'ENOENT') console.warn(JSON.stringify({
      event: 'recent_files_unreadable', store, code: error.code, error: error.message }));
    return [];
  }
}
module.exports = { RecentFiles, limit };
