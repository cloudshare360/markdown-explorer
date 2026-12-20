const path = require('path');
const { createServer } = require('./app');

function parseArgs(args) {
  let port = 8088;
  let root = process.cwd();
  let help = false;
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '-p' || a === '--port') { port = parseInt(args[i + 1], 10); i++; }
    else if (a === '-h' || a === '--help') { help = true; }
    else root = path.resolve(a);
  }
  return { port, root, help };
}

function main(args) {
  const { port, root, help } = parseArgs(args);
  if (help) {
    console.log('Usage: markdown-explorer [folder] [-p port]');
    process.exit(0);
  }
  const server = createServer(root);
  server.listen(port, () => {
    console.log('markdown-explorer serving ' + root + ' on http://localhost:' + port);
  });
  return server;
}

module.exports = { parseArgs, main };
