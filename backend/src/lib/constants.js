const IGNORE_DIRS = new Set(['node_modules', '.git', 'data', 'build', 'dist', 'target', '.terraform', '.kilo']);
const MAX_READ = 2 * 1024 * 1024;
const MAX_WRITE = 10 * 1024 * 1024;
const MAX_RAW = 25 * 1024 * 1024;
const PROBE_BYTES = 8192;
const STATE_FILE = '/tmp/markdown-explorer-state.json';

const RAW_TYPES = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.bmp': 'image/bmp',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.avif': 'image/avif'
};

const STATIC_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon'
};

module.exports = {
  IGNORE_DIRS,
  MAX_READ,
  MAX_WRITE,
  MAX_RAW,
  PROBE_BYTES,
  STATE_FILE,
  RAW_TYPES,
  STATIC_TYPES
};
