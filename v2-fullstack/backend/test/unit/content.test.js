const fs = require('fs');
const os = require('os');
const path = require('path');
const { isBinaryBuffer, readRange, utf8SafeLength } = require('../../src/lib/content');

describe('isBinaryBuffer', () => {
  test('empty buffer is not binary', () => {
    expect(isBinaryBuffer(Buffer.alloc(0))).toBe(false);
    expect(isBinaryBuffer(null)).toBe(false);
  });

  test('NUL byte marks binary', () => {
    expect(isBinaryBuffer(Buffer.from([65, 0, 66]))).toBe(true);
    expect(isBinaryBuffer(Buffer.from('plain text\n'))).toBe(false);
  });

  test('control-byte ratio over 30% marks binary', () => {
    expect(isBinaryBuffer(Buffer.from([1, 2, 3, 4, 65, 66, 67, 68, 69, 70]))).toBe(true);
    expect(isBinaryBuffer(Buffer.from([1, 65, 66, 67, 68, 69, 70, 71, 72, 73]))).toBe(false);
  });

  test('tabs and newlines are text', () => {
    expect(isBinaryBuffer(Buffer.from('a\tb\nc\r\nd'))).toBe(false);
  });
});

describe('utf8SafeLength', () => {
  test('returns full length for ASCII and at EOF', () => {
    const buf = Buffer.from('hello', 'utf8');
    expect(utf8SafeLength(buf, false)).toBe(5);
    expect(utf8SafeLength(buf, true)).toBe(5);
  });

  test('trims an incomplete trailing multibyte sequence when not at EOF', () => {
    const euro = Buffer.from('a\u20ac', 'utf8');
    expect(utf8SafeLength(euro, true)).toBe(euro.length);
    expect(utf8SafeLength(euro.subarray(0, euro.length - 1), false)).toBe(1);
    expect(utf8SafeLength(euro.subarray(0, euro.length - 2), false)).toBe(1);
  });

  test('keeps a complete multibyte sequence', () => {
    const buf = Buffer.from('a\u20acb', 'utf8');
    expect(utf8SafeLength(buf, false)).toBe(buf.length);
  });
});

describe('readRange', () => {
  let tmp;
  let file;
  beforeEach(() => {
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'me-content-'));
    file = path.join(tmp, 'data.txt');
    fs.writeFileSync(file, '0123456789');
  });
  afterEach(() => {
    fs.rmSync(tmp, { recursive: true, force: true });
  });

  const read = (start, length) => new Promise((resolve, reject) => {
    readRange(file, start, length, (err, buf) => (err ? reject(err) : resolve(buf)));
  });

  test('reads a slice at an offset', async () => {
    const buf = await read(2, 4);
    expect(buf.toString('utf8')).toBe('2345');
  });

  test('stops at EOF when length exceeds remaining bytes', async () => {
    const buf = await read(8, 100);
    expect(buf.toString('utf8')).toBe('89');
  });

  test('returns empty buffer when starting past EOF', async () => {
    const buf = await read(20, 5);
    expect(buf.length).toBe(0);
  });

  test('rejects for a missing file', async () => {
    await expect(read(0, 1)).resolves.toBeTruthy();
    await expect(new Promise((resolve, reject) => {
      readRange(path.join(tmp, 'nope.txt'), 0, 1, (err) => (err ? reject(err) : resolve()));
    })).rejects.toBeTruthy();
  });
});
