const fs = require('fs');
const os = require('os');
const path = require('path');
const { createServer } = require('../../../backend/src/app');

const ROOT = process.env.E2E_ROOT || path.join(os.tmpdir(), 'me-e2e-root');
const PORT = parseInt(process.env.E2E_PORT || '8123', 10);
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');

fs.rmSync(ROOT, { recursive: true, force: true });
fs.mkdirSync(path.join(ROOT, 'sub'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'README.md'), '# E2E Fixture\n\nHello **world**\n');
fs.writeFileSync(path.join(ROOT, 'editable.md'), '# Editable\n\noriginal\n');
fs.writeFileSync(path.join(ROOT, 'save-test.md'), 'save me\n');
fs.writeFileSync(path.join(ROOT, 'sub', 'notes.md'), '# Notes\n');
fs.writeFileSync(path.join(ROOT, 'image.png'), PNG);
fs.writeFileSync(path.join(ROOT, 'archive.tar.gz'), 'not really a tarball');
fs.writeFileSync(path.join(ROOT, 'blob.dat'), Buffer.from([0, 1, 2, 3, 0, 255]));
fs.writeFileSync(path.join(ROOT, 'big.txt'), 'line\n'.repeat(450000));
try { fs.unlinkSync('/tmp/markdown-explorer-state.json'); } catch (e) {}

const server = createServer(ROOT);
server.listen(PORT, () => {
  console.log('e2e server on http://localhost:' + PORT + ' root ' + ROOT);
});
