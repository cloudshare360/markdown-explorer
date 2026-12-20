// Validate all ```mermaid blocks in docs/ parse with the mermaid parser.
// Usage: node perf/validate-mermaid.js [file ...]
'use strict';
const fs = require('fs');
const path = require('path');
const mermaid = require('mermaid');

const files = process.argv.slice(2);
const targets = files.length
  ? files
  : (function walk(dir, out = []) {
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const p = path.join(dir, e.name);
        if (e.isDirectory()) walk(p, out);
        else if (e.name.endsWith('.md')) out.push(p);
      }
      return out;
    })('docs');

const blockRe = /```mermaid\n([\s\S]+?)```/g;
let failed = 0;
let count = 0;

for (const f of targets) {
  const txt = fs.readFileSync(f, 'utf8');
  let m;
  while ((m = blockRe.exec(txt)) !== null) {
    count++;
    try {
      mermaid.parse(m[1]);
      console.log('OK   ' + f + ' (#' + count + ')');
    } catch (e) {
      failed++;
      console.log('FAIL ' + f + ' (#' + count + '): ' + String(e.message).split('\n')[0]);
    }
  }
}

console.log('\n' + (failed ? 'FAILED: ' + failed : 'All mermaid diagrams valid') + ' (' + count + ' checked)');
process.exit(failed ? 1 : 0);