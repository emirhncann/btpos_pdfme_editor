import { describe, expect, it } from 'vitest';
import { BTPOS_VARIABLES } from '../src/btposVariables';

const HINT =
  'Ad solda, tutar sağda görünsün isterseniz iki metin alanını aynı hizada yan yana koyun. Alanları tek satır yüksekliğinde bırakın; kasa satır sayısına göre uzatır ve alttaki öğeleri kaydırır.';

describe('alt alta ödeme değişkenleri', () => {
  const vars = BTPOS_VARIABLES.flatMap((g) => g.variables);

  it('list, list_names ve list_amounts örnek satır sonu ve ipucu ile durur', () => {
    const list = vars.find((v) => v.key === 'sale_payments.list');
    const names = vars.find((v) => v.key === 'sale_payments.list_names');
    const amounts = vars.find((v) => v.key === 'sale_payments.list_amounts');
    expect(list?.label).toBe('Ödemeler (alt alta)');
    expect(list?.example).toBe('Nakit: 100,00\nKart (Ziraat): 200,00\nAçık Hesap: 150,00');
    expect(names?.example).toBe('Nakit\nKart (Ziraat)\nAçık Hesap');
    expect(amounts?.example).toBe('100,00\n200,00\n150,00');
    expect(list?.hint).toBe(HINT);
    expect(names?.hint).toBe(HINT);
    expect(amounts?.hint).toBe(HINT);
  });
});
