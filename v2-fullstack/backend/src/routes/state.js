const { loadState, saveState } = require('../lib/state');
const { json } = require('../lib/respond');

function handleState(req, res) {
  if (req.method === 'GET') {
    json(res, 200, loadState());
    return;
  }
  if (req.method === 'PUT') {
    let body = '';
    req.on('data', c => { body += c; });
    req.on('end', () => {
      try {
        saveState(JSON.parse(body));
        json(res, 200, { ok: true });
      } catch (e) {
        json(res, 400, { error: String(e) });
      }
    });
    return;
  }
  json(res, 405, { error: 'Method not allowed' });
}

module.exports = { handleState };
