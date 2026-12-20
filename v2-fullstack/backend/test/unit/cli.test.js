const path = require('path');
const { parseArgs } = require('../../src/cli');

describe('parseArgs', () => {
  test('defaults to port 8088 and cwd root', () => {
    const a = parseArgs([]);
    expect(a).toEqual({ port: 8088, root: process.cwd(), help: false });
  });

  test('-p / --port sets the port', () => {
    expect(parseArgs(['-p', '9000']).port).toBe(9000);
    expect(parseArgs(['--port', '9123']).port).toBe(9123);
  });

  test('positional arg sets root via path.resolve', () => {
    expect(parseArgs(['/tmp/some-folder']).root).toBe(path.resolve('/tmp/some-folder'));
    expect(parseArgs(['relative-dir']).root).toBe(path.resolve('relative-dir'));
  });

  test('last positional arg wins', () => {
    expect(parseArgs(['/tmp/a', '/tmp/b']).root).toBe(path.resolve('/tmp/b'));
  });

  test('-h / --help sets help flag', () => {
    expect(parseArgs(['-h']).help).toBe(true);
    expect(parseArgs(['--help']).help).toBe(true);
  });

  test('folder and port can be combined', () => {
    const a = parseArgs(['/tmp/ws', '-p', '8888']);
    expect(a.root).toBe(path.resolve('/tmp/ws'));
    expect(a.port).toBe(8888);
    expect(a.help).toBe(false);
  });
});
