'use strict';
// A minimal zip file, without compression, for staff lists. Files are [name, text] pairs.
{
  const enc = new TextEncoder();
  const TABLE = Uint32Array.from({ length: 256 }, (_, n) => {
    for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
    return n >>> 0;
  });
  const crc = (bytes) => {
    let c = 0xffffffff;
    for (const b of bytes) c = TABLE[(c ^ b) & 255] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  globalThis.zip = (files) => {
    const parts = [];
    const index = [];
    let at = 0;
    const record = (size, write) => {
      const v = new DataView(new ArrayBuffer(size));
      write(v);
      return new Uint8Array(v.buffer);
    };
    for (const [name, body] of files) {
      const n = enc.encode(name);
      const data = enc.encode(body);
      const sum = crc(data);
      const common = (v, o) => {
        v.setUint16(o, 20, true);
        v.setUint16(o + 2, 0x0800, true);
        v.setUint16(o + 8, 0x21, true); // 1 January 1980, so equal lists give equal files
        v.setUint32(o + 10, sum, true);
        v.setUint32(o + 14, data.length, true);
        v.setUint32(o + 18, data.length, true);
        v.setUint16(o + 22, n.length, true);
      };
      const start = at;
      const head = record(30, (v) => (v.setUint32(0, 0x04034b50, true), common(v, 4)));
      parts.push(head, n, data);
      at += 30 + n.length + data.length;
      index.push(
        record(
          46,
          (v) => (
            v.setUint32(0, 0x02014b50, true),
            v.setUint16(4, 20, true),
            common(v, 6),
            v.setUint32(42, start, true)
          ),
        ),
        n,
      );
    }
    const size = index.reduce((s, b) => s + b.length, 0);
    const end = record(22, (v) => {
      v.setUint32(0, 0x06054b50, true);
      v.setUint16(8, files.length, true);
      v.setUint16(10, files.length, true);
      v.setUint32(12, size, true);
      v.setUint32(16, at, true);
    });
    return new Blob([...parts, ...index, end], { type: 'application/zip' });
  };
}
