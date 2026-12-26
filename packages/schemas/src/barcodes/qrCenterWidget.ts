import type { PropPanelWidgetProps } from '@pdfme/common';
import { createQrMatrix, qrCenterLayout, qrEccOf } from './qrCenter.js';
import type { BarcodeSchema } from './types.js';

const MAX_BYTES = 60 * 1024;
const MAX_EDGE = 256;

const buttonStyle = (disabled: boolean): Partial<CSSStyleDeclaration> => ({
  padding: '4px 8px',
  border: '1px solid #d9d9d9',
  borderRadius: '4px',
  background: '#fff',
  cursor: disabled ? 'default' : 'pointer',
  fontSize: '12px',
  opacity: disabled ? '0.6' : '1',
});

function dataUrlBytes(dataUrl: string): number {
  const comma = dataUrl.indexOf(',');
  const b64 = comma >= 0 ? dataUrl.slice(comma + 1) : dataUrl;
  return Math.floor((b64.length * 3) / 4);
}

function canvasHasAlpha(ctx: CanvasRenderingContext2D, width: number, height: number): boolean {
  const pixels = ctx.getImageData(0, 0, width, height).data;
  for (let i = 3; i < pixels.length; i += 4) {
    if (pixels[i] < 255) return true;
  }
  return false;
}

function drawFitted(
  image: HTMLImageElement,
  edge: number,
  fillWhite: boolean,
): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const srcW = image.naturalWidth || image.width || 1;
  const srcH = image.naturalHeight || image.height || 1;
  const scale = Math.min(1, edge / Math.max(srcW, srcH));
  const width = Math.max(1, Math.round(srcW * scale));
  const height = Math.max(1, Math.round(srcH * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Resim işlenemedi');
  if (fillWhite) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
  }
  ctx.drawImage(image, 0, 0, width, height);
  return { canvas, ctx };
}

async function fileToPngDataUrl(file: File): Promise<string> {
  const source = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Resim okunamadı'));
    img.src = source;
  });

  // 256 PNG çoğu fotoğrafta 60 KB'ı aşar. Sığana kadar JPEG ve daha küçük kenar dene.
  for (const edge of [MAX_EDGE, 192, 160, 128, 96, 64]) {
    const pngDraw = drawFitted(image, edge, false);
    const png = pngDraw.canvas.toDataURL('image/png');
    if (dataUrlBytes(png) <= MAX_BYTES) return png;

    if (!canvasHasAlpha(pngDraw.ctx, pngDraw.canvas.width, pngDraw.canvas.height)) {
      const jpegDraw = drawFitted(image, edge, true);
      for (const quality of [0.82, 0.7, 0.55, 0.4]) {
        const jpeg = jpegDraw.canvas.toDataURL('image/jpeg', quality);
        if (dataUrlBytes(jpeg) <= MAX_BYTES) return jpeg;
      }
    }
  }

  throw new Error('Resim çok büyük');
}

export const renderQrCenterWidget = (props: PropPanelWidgetProps) => {
  const { rootElement, activeSchema, changeSchemas } = props;
  const schema = activeSchema as unknown as BarcodeSchema;
  const schemaId = String(activeSchema.id ?? '');
  const disabled = Boolean(schema.readOnly);

  const root = document.createElement('div');
  root.style.fontSize = '12px';
  root.style.display = 'flex';
  root.style.flexDirection = 'column';
  root.style.gap = '6px';

  const title = document.createElement('div');
  title.textContent = 'Ortadaki resim';
  title.style.fontWeight = '600';
  root.appendChild(title);

  const row = document.createElement('div');
  row.style.display = 'flex';
  row.style.gap = '6px';

  const pick = document.createElement('button');
  pick.type = 'button';
  pick.textContent = 'Resim seç';
  pick.disabled = disabled;
  Object.assign(pick.style, buttonStyle(disabled));

  const clear = document.createElement('button');
  clear.type = 'button';
  clear.textContent = 'Kaldır';
  clear.disabled = disabled || !schema.centerImage;
  Object.assign(clear.style, buttonStyle(clear.disabled));

  const file = document.createElement('input');
  file.type = 'file';
  file.accept = 'image/png,image/jpeg,image/svg+xml';
  file.style.display = 'none';

  const error = document.createElement('div');
  error.style.color = '#b91c1c';
  error.style.display = 'none';

  pick.addEventListener('click', () => file.click());
  file.addEventListener('change', () => {
    const chosen = file.files?.[0];
    file.value = '';
    if (!chosen) return;
    const okType = /image\/(png|jpeg|svg\+xml)/.test(chosen.type) || /\.(png|jpe?g|svg)$/i.test(chosen.name);
    if (!okType) {
      error.textContent = 'PNG, JPEG veya SVG seçin';
      error.style.display = 'block';
      return;
    }
    void fileToPngDataUrl(chosen)
      .then((dataUrl) => {
        error.style.display = 'none';
        changeSchemas([{ key: 'centerImage', value: dataUrl, schemaId }]);
      })
      .catch((reason: unknown) => {
        error.textContent = reason instanceof Error && reason.message === 'Resim çok büyük'
          ? 'Resim çok büyük'
          : 'Resim okunamadı';
        error.style.display = 'block';
      });
  });
  clear.addEventListener('click', () => {
    changeSchemas([{ key: 'centerImage', value: '', schemaId }]);
  });

  row.append(pick, clear, file);
  root.append(row, error);

  if (schema.centerImage) {
    const preview = document.createElement('img');
    preview.src = schema.centerImage;
    preview.alt = '';
    preview.style.width = '64px';
    preview.style.height = '64px';
    preview.style.objectFit = 'contain';
    preview.style.border = '1px solid #e5e7eb';
    root.appendChild(preview);
  }

  const thermal = document.createElement('label');
  thermal.style.display = 'flex';
  thermal.style.gap = '6px';
  thermal.style.alignItems = 'center';
  const thermalBox = document.createElement('input');
  thermalBox.type = 'checkbox';
  thermalBox.checked = Boolean(schema.centerImageThermal);
  thermalBox.disabled = disabled || !schema.centerImage;
  thermalBox.addEventListener('change', () => {
    changeSchemas([{ key: 'centerImageThermal', value: thermalBox.checked, schemaId }]);
  });
  thermal.append(thermalBox, document.createTextNode('Termal önizleme'));
  root.appendChild(thermal);

  const sizeLabel = document.createElement('label');
  const size = Number(schema.centerImageSize ?? 20);
  sizeLabel.textContent = `Resim boyutu %${size}`;
  const slider = document.createElement('input');
  slider.type = 'range';
  slider.min = '10';
  slider.max = '25';
  slider.step = '1';
  slider.value = String(size);
  slider.disabled = disabled;
  slider.addEventListener('input', () => {
    sizeLabel.textContent = `Resim boyutu %${slider.value}`;
  });
  slider.addEventListener('change', () => {
    changeSchemas([{ key: 'centerImageSize', value: Number(slider.value), schemaId }]);
  });
  root.append(sizeLabel, slider);

  const note = document.createElement('div');
  note.style.color = '#6b7280';
  note.textContent =
    'Ortası resimli QR yazıcının kendi QR komutuyla basılamaz; görüntü olarak basılır (hız farkı çok az).';
  root.appendChild(note);

  if (schema.centerImage && schema.content) {
    try {
      const qr = createQrMatrix(schema.content, qrEccOf(schema));
      const layout = qrCenterLayout(qr.modules.size, schema.centerImageSize, schema.centerImagePadding);
      if (layout.shrunk) {
        const warn = document.createElement('div');
        warn.style.color = '#b45309';
        warn.textContent = 'Logo karesi küçültüldü; QR okunabilirliği için alan %20 ile sınırlı.';
        root.appendChild(warn);
      }
    } catch {
      /* içerik QR değilse uyarı yok */
    }
  }

  rootElement.appendChild(root);
};
