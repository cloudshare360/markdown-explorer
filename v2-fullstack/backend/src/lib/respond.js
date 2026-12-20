function send(res, code, body, type) {
  res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*' });
  res.end(body);
}

function json(res, code, obj) {
  send(res, code, JSON.stringify(obj), 'application/json');
}

module.exports = { send, json };
