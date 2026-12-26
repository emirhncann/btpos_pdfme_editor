import { Schema } from '@pdfme/common';
import { BARCODE_TYPES } from './constants.js';

export type BarcodeSchema = Schema & {
  type: (typeof BARCODE_TYPES)[number];
  backgroundColor: string;
  barColor: string;
  textColor?: string;
  includetext?: boolean;
  /** QR ortasındaki resim. PNG/JPEG data URL. Boşsa düz QR. */
  centerImage?: string;
  /** Resim kenarı, QR genişliğinin yüzdesi. 10–25. */
  centerImageSize?: number;
  /** Resmin çevresindeki beyaz boşluk, modül. */
  centerImagePadding?: number;
  errorCorrection?: 'L' | 'M' | 'Q' | 'H';
  /** Yalnız editör: logoyu termal eşikle (160) siyah-beyaz göster. */
  centerImageThermal?: boolean;
};

export type BarcodeTypes = (typeof BARCODE_TYPES)[number];
