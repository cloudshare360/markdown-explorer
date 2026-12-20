const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const { createServer: createApiServer } = require('../../../../backend/src/app');

const ROOT = process.env.E2E_ROOT || path.join(os.tmpdir(), 'me-e2e-root');
const STATIC_PORT = 8092;
const API_PORT = 8090;
const API_BASE_OVERRIDE = 'http://localhost:' + API_PORT;
const DIST = path.join(__dirname, '..', '..', 'dist', 'angular-temp');

fs.rmSync(ROOT, { recursive: true, force: true });
fs.mkdirSync(path.join(ROOT, 'sub'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'README.md'), '# E2E Fixture\n\nHello **world**\n');
fs.writeFileSync(path.join(ROOT, 'editable.md'), '# Editable\n\noriginal\n');
fs.writeFileSync(path.join(ROOT, 'save-test.md'), 'save me\n');
fs.writeFileSync(path.join(ROOT, 'sub', 'notes.md'), '# Notes\n');
fs.writeFileSync(path.join(ROOT, 'image.png'),
  Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64'));
fs.writeFileSync(path.join(ROOT, 'archive.tar.gz'), 'not really a tarball');
fs.writeFileSync(path.join(ROOT, 'blob.dat'), Buffer.from([0, 1, 2, 3, 0, 255]));
fs.writeFileSync(path.join(ROOT, 'big.txt'), 'line\n'.repeat(450000));
try { fs.unlinkSync('/tmp/markdown-explorer-state.json'); } catch (e) {}

const apiServer = createApiServer(ROOT);

const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.map': 'application/json' };

const staticServer = http.createServer((req, res) => {
  const urlPath = decodeURIComponent(req.url.split('?')[0]);
  let filePath = path.join(DIST, urlPath === '/' ? 'index.html' : urlPath);
  if (!filePath.startsWith(DIST)) { res.writeHead(403); res.end(); return; }
  if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
    let content = fs.readFileSync(filePath, 'utf8');
    if (path.extname(filePath) === '.html') {
      const inject = '<script>window.API_BASE = ' + JSON.stringify(API_BASE_OVERRIDE) + ';</script>';
      content = content.replace('<head>', '<head>\n' + inject);
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(content);
      return;
    }
    res.writeHead(200, { 'Content-Type': mime[path.extname(filePath)] || 'application/octet-stream' });
    fs.createReadStream(filePath).pipe(res);
  } else if (fs.existsSync(path.join(DIST, 'index.html'))) {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    fs.createReadStream(path.join(DIST, 'index.html')).pipe(res);
  } else {
    res.writeHead(404); res.end('not found');
  }
});

apiServer.listen(API_PORT, () => {
  staticServer.listen(STATIC_PORT, () => {
    console.log('Angular E2E: static on http://localhost:' + STATIC_PORT + ', api on http://localhost:' + API_PORT + ', root ' + ROOT);
  });
});
