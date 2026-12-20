const { setWorldConstructor } = require('@cucumber/cucumber');
const { spawn } = require('child_process');
const fs = require('fs');
const { mkdtemp, writeFile, mkdir, rm } = require('fs/promises');
const { join } = require('path');
const { tmpdir } = require('os');

const PNG_1x1 = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
const STATE_FILE = '/tmp/markdown-explorer-state.json';

class ApiWorld {
  constructor() {
    this.root = null;
    this.server = null;
    this.port = 0;
    this.response = null;
    this.rawBody = null;
    this.json = null;
  }

  async prepareRoot() {
    this.root = await mkdtemp(join(tmpdir(), 'me-cucumber-'));
    await mkdir(join(this.root, 'sub'), { recursive: true });
    await writeFile(join(this.root, 'README.md'), '# Hello World\n');
    await writeFile(join(this.root, 'sub', 'notes.md'), '# notes\n');
    await writeFile(join(this.root, 'pixel.png'), PNG_1x1);
    await writeFile(join(this.root, 'blob.unknown'), Buffer.from([0, 1, 2, 3, 0, 255, 254, 10]));
    await writeFile(join(this.root, 'big.txt'), 'line\n'.repeat(450000));
    try { fs.unlinkSync(STATE_FILE); } catch (e) {}
  }

  async startServer() {
    this.port = 18100 + Math.floor(Math.random() * 800);
    const bin = join(__dirname, '..', '..', '..', 'bin', 'markdown-explorer.js');
    this.server = spawn('node', [bin, this.root, '-p', String(this.port)], { stdio: ['ignore', 'ignore', 'pipe'] });
    let ready = false;
    for (let i = 0; i < 100; i++) {
      try {
        const r = await fetch(this.url('/api/state'));
        if (r.ok) { ready = true; break; }
      } catch (e) {}
      await new Promise(res => setTimeout(res, 100));
    }
    if (!ready) throw new Error('server did not start');
  }

  async teardown() {
    if (this.server) { this.server.kill('SIGTERM'); this.server = null; }
    if (this.root) { await rm(this.root, { recursive: true, force: true }); this.root = null; }
    try { fs.unlinkSync(STATE_FILE); } catch (e) {}
  }

  url(pathAndQuery) {
    return 'http://localhost:' + this.port + pathAndQuery;
  }

  async readBody() {
    this.rawBody = Buffer.from(await this.response.arrayBuffer());
    const ct = this.response.headers.get('content-type') || '';
    this.json = null;
    if (ct.includes('application/json')) this.json = JSON.parse(this.rawBody.toString('utf8'));
  }
}

setWorldConstructor(ApiWorld);
module.exports = { ApiWorld, PNG_1x1 };
