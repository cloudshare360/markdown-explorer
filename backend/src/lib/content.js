const fs = require('fs');

function isBinaryBuffer(buf) {
  if (!buf || !buf.length) return false;
  if (buf.includes(0)) return true;
  let suspicious = 0;
  for (let i = 0; i < buf.length; i++) {
    const b = buf[i];
    if (b < 7 || (b > 14 && b < 32)) suspicious++;
  }
  return suspicious / buf.length > 0.3;
}

function readRange(file, start, length, cb) {
  fs.open(file, 'r', (err, fd) => {
    if (err) return cb(err);
    const chunks = [];
    let total = 0;
    const step = () => {
      const remaining = length - total;
      if (remaining <= 0) { fs.close(fd, () => cb(null, Buffer.concat(chunks))); return; }
      const buf = Buffer.alloc(Math.min(65536, remaining));
      fs.read(fd, buf, 0, buf.length, start + total, (rerr, n) => {
        if (rerr) { fs.close(fd, () => cb(rerr)); return; }
        if (n === 0) { fs.close(fd, () => cb(null, Buffer.concat(chunks))); return; }
        chunks.push(buf.subarray(0, n));
        total += n;
        step();
      });
    };
    step();
  });
}

function utf8SafeLength(buf, atEof) {
  if (atEof || !buf.length) return buf.length;
  let i = buf.length - 1;
  let cont = 0;
  while (i >= 0 && cont < 3 && (buf[i] & 0xC0) === 0x80) { i--; cont++; }
  if (i < 0) return buf.length;
  const b = buf[i];
  let need = 1;
  if ((b & 0xE0) === 0xC0) need = 2;
  else if ((b & 0xF0) === 0xE0) need = 3;
  else if ((b & 0xF8) === 0xF0) need = 4;
  const have = buf.length - i;
  if (need > 1 && have < need) return i;
  return buf.length;
}

module.exports = { isBinaryBuffer, readRange, utf8SafeLength };
