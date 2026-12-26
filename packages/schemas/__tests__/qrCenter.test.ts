import jsQR from 'jsqr';
import QRCode from 'qrcode';
import { qrVectorPath } from '../src/barcodes/pdfRender.js';
import { centerHole, qrCenterLayout, qrEccOf } from '../src/barcodes/qrCenter.js';

const rasterize = (
  path: string,
  size: number,
  scale: number,
  logo?: { start: number; size: number },
) => {
  const px = size * scale;
  const quiet = 4 * scale;
  const full = px + quiet * 2;
  const data = new Uint8ClampedArray(full * full * 4).fill(255);
  const re = /M([\d.]+) ([\d.]+)H([\d.]+)V([\d.]+)H[\d.]+Z/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(path))) {
    const [x0, a, x1, b] = m.slice(1).map((v) => Math.round(Number(v) * scale));
    for (let y = a; y < b; y += 1) {
      for (let x = x0; x < x1; x += 1) {
        const i = ((y + quiet) * full + x + quiet) * 4;
        data[i] = data[i + 1] = data[i + 2] = 0;
      }
    }
  }
  if (logo) {
    const x0 = logo.start * scale;
    const y0 = logo.start * scale;
    const side = logo.size * scale;
    for (let y = y0; y < y0 + side; y += 1) {
      for (let x = x0; x < x0 + side; x += 1) {
        const i = ((y + quiet) * full + x + quiet) * 4;
        data[i] = data[i + 1] = data[i + 2] = 0;
      }
    }
  }
  return { data, full };
};

const payloadFor = (modules: number) => {
  for (let len = 1; len < 120; len += 1) {
    const value = `https://p.co/${'A'.repeat(len)}`;
    const qr = QRCode.create(value, { errorCorrectionLevel: 'H' });
    if (qr.modules.size === modules) return value;
  }
  throw new Error(`${modules} modüllük yük bulunamadı`);
};

describe('QR orta resmi', () => {
  test('boş centerImage önceki M yolu ile aynı', () => {
    const value = 'https://pavo.example/r/ABC123?x=1';
    expect(qrEccOf({ centerImage: '', errorCorrection: 'M' })).toBe('M');
    const qr = QRCode.create(value, { errorCorrectionLevel: 'M' });
    const n = qr.modules.size;
    expect(qrVectorPath(qr.modules, n, n)).toBe(qrVectorPath(qr.modules, n, n, false, undefined));
  });

  test.each([29, 33])('%i modülde logo boyutları okunur', (modules) => {
    const value = payloadFor(modules);
    const qr = QRCode.create(value, { errorCorrectionLevel: 'H' });
    expect(qr.modules.size).toBe(modules);
    for (const size of [10, 20, 25]) {
      const layout = qrCenterLayout(modules, size, 1);
      expect(layout.start).toBeGreaterThanOrEqual(8);
      expect(layout.start + layout.outer).toBeLessThanOrEqual(modules - 8);
      const path = qrVectorPath(qr.modules, modules, modules, false, centerHole(layout));
      const logo = { start: layout.start + layout.pad, size: layout.inner };
      const { data, full } = rasterize(path, modules, 6, logo);
      expect(jsQR(data, full, full)?.data).toBe(value);
    }
  });

  test('küçük QR köşe desenine taşmaz', () => {
    const layout = qrCenterLayout(21, 25, 1);
    expect(layout.shrunk).toBe(true);
    expect(layout.start).toBeGreaterThanOrEqual(8);
    expect(layout.start + layout.outer).toBeLessThanOrEqual(13);
  });
});
