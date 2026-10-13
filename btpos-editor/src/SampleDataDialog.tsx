import { useEffect, useMemo, useState } from 'react';
import { BTPOS_VARIABLES } from './btposVariables';
import {
  readSampleOverrides,
  writeSampleOverrides,
  type SampleOverrides,
} from './lib/sampleData';

const rank = (label: string) =>
  label === 'Etiket — Ürün' ? 0 : label.startsWith('Etiket') ? 1 : 2;

type Props = {
  open: boolean;
  onClose: () => void;
  onApply: (overrides: SampleOverrides) => void;
};

export function SampleDataDialog({ open, onClose, onApply }: Props) {
  const groups = useMemo(
    () =>
      [...BTPOS_VARIABLES]
        .filter((g) => g.variables.some((v) => v.kind === 'text'))
        .sort((a, b) => rank(a.label) - rank(b.label)),
    [],
  );
  const [draft, setDraft] = useState<SampleOverrides>({});

  useEffect(() => {
    if (!open) return;
    const saved = readSampleOverrides();
    const next: SampleOverrides = {};
    for (const g of groups) {
      for (const v of g.variables) {
        if (v.kind !== 'text') continue;
        next[v.key] = saved[v.key] ?? v.example ?? '';
      }
    }
    setDraft(next);
  }, [open, groups]);

  if (!open) return null;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.35)',
        zIndex: 50,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
      onClick={onClose}
    >
      <form
        onClick={(event) => event.stopPropagation()}
        onSubmit={(event) => {
          event.preventDefault();
          writeSampleOverrides(draft);
          onApply(draft);
          onClose();
        }}
        style={{
          background: '#fff',
          width: 480,
          maxHeight: '80vh',
          overflow: 'auto',
          borderRadius: 8,
          padding: 16,
          boxShadow: '0 8px 24px rgba(0,0,0,0.18)',
        }}
      >
        <strong>Örnek ürün</strong>
        <p style={{ margin: '6px 0 12px', color: '#6b7280', fontSize: 13 }}>
          Tuvalde örnek değerler gösterilir; alana tıklayınca değişken adı görünür.
        </p>
        {groups.map((g) => (
          <fieldset key={g.table} style={{ border: '1px solid #e5e7eb', marginBottom: 12 }}>
            <legend style={{ fontSize: 13, padding: '0 4px' }}>{g.label}</legend>
            {g.variables
              .filter((v) => v.kind === 'text')
              .map((v) => (
                <label key={v.key} style={{ display: 'block', fontSize: 13, marginBottom: 8 }}>
                  {v.label}
                  <input
                    value={draft[v.key] ?? ''}
                    onChange={(event) =>
                      setDraft((prev) => ({ ...prev, [v.key]: event.target.value }))
                    }
                    style={{ display: 'block', width: '100%', marginTop: 2, boxSizing: 'border-box' }}
                  />
                </label>
              ))}
          </fieldset>
        ))}
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
          <button
            type="button"
            onClick={() => {
              const next: SampleOverrides = {};
              for (const g of groups) {
                for (const v of g.variables) {
                  if (v.kind !== 'text') continue;
                  next[v.key] = v.example ?? '';
                }
              }
              writeSampleOverrides({});
              setDraft(next);
              onApply({});
            }}
          >
            Varsayılana dön
          </button>
          <button type="button" onClick={onClose}>
            Vazgeç
          </button>
          <button type="submit">Kaydet</button>
        </div>
      </form>
    </div>
  );
}
