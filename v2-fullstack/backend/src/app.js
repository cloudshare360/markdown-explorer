const http = require('http');
const { handleTree } = require('./routes/tree');
const { handleState } = require('./routes/state');
const { handleFile } = require('./routes/file');
const { handleRaw } = require('./routes/raw');
const { handleStatic } = require('./routes/static');

function createRequestHandler(root) {
  return (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    const p = url.pathname;
    if (req.method === 'OPTIONS') {
      res.writeHead(204, {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, PUT, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Content-Length': '0',
        'Cache-Control': 'no-store'
      });
      res.end();
      return;
    }
    if (p === '/api/tree') return handleTree(req, res, { root, url });
    if (p === '/api/state') return handleState(req, res);
    if (p === '/api/file') return handleFile(req, res, { root, url });
    if (p === '/api/raw') return handleRaw(req, res, { root, url });
    return handleStatic(req, res, { url });
  };
}

function createServer(root) {
  return http.createServer(createRequestHandler(root));
}

module.exports = { createRequestHandler, createServer };
