import jsQR from 'jsqr';
import QRCode from 'qrcode';
import { qrVectorPath } from '../src/barcodes/pdfRender.js';

const rasterize = (path: string, size: number, scale: number, yUp = false) => {
  const px = size * scale;
  const quiet = 4 * scale;
  const full = px + quiet * 2;
  const data = new Uint8ClampedArray(full * full * 4).fill(255);
  const re = /M([\d.]+) ([\d.]+)H([\d.]+)V([\d.]+)H[\d.]+Z/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(path))) {
    const [x0, a, x1, b] = m.slice(1).map((v) => Math.round(Number(v) * scale));
    const [y0, y1] = yUp ? [px - b, px - a] : [a, b];
    for (let y = y0; y < y1; y += 1) {
      for (let x = x0; x < x1; x += 1) {
        const i = ((y + quiet) * full + x + quiet) * 4;
        data[i] = data[i + 1] = data[i + 2] = 0;
      }
    }
  }
  return { data, full };
};

describe('qrVectorPath', () => {
  test('bitişik modüller satır bazında tek dikdörtgen olur', () => {
    const modules = {
      size: 3,
      get: (r: number, c: number) => (r === 0 ? 1 : c === 1 ? 1 : 0),
    };
    expect(qrVectorPath(modules, 3, 3)).toBe('M0 0H3V1H0ZM1 1H2V2H1ZM1 2H2V3H1Z');
  });

  test('çizilen yol QR olarak okunur', () => {
    const value = 'https://pavo.example/r/ABC123?x=1';
    const qr = QRCode.create(value, { errorCorrectionLevel: 'M' });
    const n = qr.modules.size;
    const path = qrVectorPath(qr.modules, n, n);
    const { data, full } = rasterize(path, n, 4);
    expect(jsQR(data, full, full)?.data).toBe(value);
  });

  test('yUp: PDF koordinatında (alttan yukarı) aynı QR', () => {
    const value = 'https://pavo.example/r/ABC123?x=1';
    const qr = QRCode.create(value, { errorCorrectionLevel: 'M' });
    const n = qr.modules.size;
    const path = qrVectorPath(qr.modules, n, n, true);
    expect(path.startsWith(`M0 ${n - 1}H`)).toBe(true);
    const { data, full } = rasterize(path, n, 4, true);
    expect(jsQR(data, full, full)?.data).toBe(value);
  });
});
