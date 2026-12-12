// Generates crisp PNG icons (180x180 apple-touch-icon and 512x512 manifest icon)
// using pure Node.js zlib without external image dependencies.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n += 1) {
  let c = n;
  for (let k = 0; k < 8; k += 1) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  crcTable[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4 + 1;
  const raw = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y += 1) {
    raw[y * stride] = 0; // filter None
    rgba.copy(raw, y * stride + 1, y * width * 4, (y + 1) * width * 4);
  }

  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function mix(a, b, t) {
  return a + (b - a) * t;
}

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

// Signed distance to a symmetric shield shape normalized to [-1, 1]
function shieldSdf(nx, ny) {
  const ax = Math.abs(nx);
  // Top roof slope
  const topY = -0.60 + ax * 0.36;
  const dTop = topY - ny;
  // Sides tapering smoothly into pointed bottom
  const sideWidth = ny < -0.02
    ? 0.46
    : 0.46 * (1 - Math.pow(clamp((ny + 0.02) / 0.64, 0, 1), 1.75));
  const dSide = ax - sideWidth;
  const dBottom = ny - 0.62;
  return Math.max(dTop, dSide, dBottom);
}

function renderIcon(size) {
  const rgba = Buffer.alloc(size * size * 4);
  const aa = 2.2 / size;

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const u = (x + 0.5) / size;
      const v = (y + 0.5) / size;
      const nx = u * 2 - 1;
      const ny = v * 2 - 1;

      // Subtle diagonal dark slate background
      const grad = clamp((u * 0.45 + v * 0.55), 0, 1);
      let r = mix(22, 9, grad);
      let g = mix(30, 11, grad);
      let b = mix(40, 15, grad);

      // Soft ambient emerald glow in the center
      const centerDist = Math.hypot(nx, ny + 0.02);
      const glow = Math.exp(-centerDist * centerDist * 3.8) * 0.24;
      r = mix(r, 52, glow);
      g = mix(g, 211, glow);
      b = mix(b, 153, glow);

      // Shield fill & crisp stroke
      const sd = shieldSdf(nx, ny);
      const fillMask = 1 - smoothstep(-aa, aa, sd);
      if (fillMask > 0) {
        r = mix(r, 52, fillMask * 0.16);
        g = mix(g, 211, fillMask * 0.16);
        b = mix(b, 153, fillMask * 0.16);
      }

      const strokeDist = Math.abs(sd) - 0.042;
      const strokeMask = 1 - smoothstep(-aa, aa, strokeDist);
      if (strokeMask > 0) {
        const sg = clamp((ny + 0.65) / 1.25, 0, 1);
        const sr = mix(110, 16, sg);
        const sgr = mix(231, 185, sg);
        const sb = mix(183, 129, sg);
        r = mix(r, sr, strokeMask);
        g = mix(g, sgr, strokeMask);
        b = mix(b, sb, strokeMask);
      }

      // Inner focus ring
      const ringDist = Math.abs(Math.hypot(nx, ny + 0.03) - 0.18) - 0.032;
      const ringMask = 1 - smoothstep(-aa, aa, ringDist);
      if (ringMask > 0) {
        r = mix(r, 236, ringMask);
        g = mix(g, 253, ringMask);
        b = mix(b, 245, ringMask);
      }

      // Center calm emerald dot
      const dotDist = Math.hypot(nx, ny + 0.03) - 0.062;
      const dotMask = 1 - smoothstep(-aa, aa, dotDist);
      if (dotMask > 0) {
        r = mix(r, 52, dotMask);
        g = mix(g, 211, dotMask);
        b = mix(b, 153, dotMask);
      }

      const idx = (y * size + x) * 4;
      rgba[idx] = Math.round(clamp(r, 0, 255));
      rgba[idx + 1] = Math.round(clamp(g, 0, 255));
      rgba[idx + 2] = Math.round(clamp(b, 0, 255));
      rgba[idx + 3] = 255;
    }
  }

  return encodePng(size, size, rgba);
}

const outDir = path.resolve(process.cwd(), 'public');
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'apple-touch-icon.png'), renderIcon(180));
fs.writeFileSync(path.join(outDir, 'icon-512.png'), renderIcon(512));
console.log('Generated public/apple-touch-icon.png and public/icon-512.png');
