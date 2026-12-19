import { useEffect, useRef, useState } from 'react';
import { BTPOS_VARIABLES } from './btposVariables';
import type { BtposVariable } from './insertVariable';

export function VariablesPanel({ onInsert }: { onInsert: (v: BtposVariable) => void }) {
  const [open, setOpen] = useState(false);
  const [flash, setFlash] = useState<{ key: string; text: string } | null>(null);
  const [query, setQuery] = useState('');
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  const show = (key: string, text: string) => {
    setFlash({ key, text });
    window.setTimeout(() => setFlash((f) => (f?.key === key ? null : f)), 1400);
  };

  const insert = (v: BtposVariable) => {
    onInsert(v);
    show(v.key, 'Tasarıma eklendi');
  };

  const copy = (v: BtposVariable) => {
    const text = v.kind === 'table' ? v.key : `{${v.key}}`;
    void navigator.clipboard.writeText(text).then(() => show(v.key, 'Kopyalandı'));
  };

  const q = query.trim().toLocaleLowerCase('tr');
  const groups = BTPOS_VARIABLES.map((g) => ({
    ...g,
    variables: q
      ? g.variables.filter(
          (v) => v.label.toLocaleLowerCase('tr').includes(q) || v.key.toLowerCase().includes(q),
        )
      : g.variables,
  })).filter((g) => g.variables.length > 0);

  return (
    <div ref={rootRef} style={{ position: 'relative' }}>
      <button type="button" onClick={() => setOpen((o) => !o)}>
        Değişkenler
      </button>
      {open && (
        <div
          style={{
            position: 'absolute',
            top: 'calc(100% + 4px)',
            left: 0,
            zIndex: 20,
            width: 340,
            maxHeight: 460,
            overflow: 'auto',
            background: '#fff',
            border: '1px solid #e5e7eb',
            borderRadius: 8,
            boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
          }}
        >
          <div
            style={{
              padding: '8px 12px',
              fontSize: 12,
              color: '#6b7280',
              background: '#f9fafb',
              position: 'sticky',
              top: 0,
              zIndex: 1,
            }}
          >
            Tıklayınca tasarıma eklenir (sayfadaki son öğenin altına).
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ara…"
              autoFocus
              style={{
                display: 'block',
                width: '100%',
                marginTop: 6,
                padding: '6px 8px',
                border: '1px solid #e5e7eb',
                borderRadius: 6,
                fontSize: 13,
                boxSizing: 'border-box',
              }}
            />
          </div>
          {groups.map((g) => (
            <div key={g.table}>
              <div
                style={{
                  padding: '6px 12px',
                  fontSize: 11,
                  fontWeight: 700,
                  color: '#4b5563',
                  background: '#f3f4f6',
                }}
              >
                {g.label}
              </div>
              {g.variables.map((v) => {
                const note = flash?.key === v.key ? flash.text : null;
                return (
                  <div key={v.key} style={{ display: 'flex', alignItems: 'stretch', borderBottom: '1px solid #f3f4f6' }}>
                    <button
                      type="button"
                      onClick={() => insert(v)}
                      title="Tasarıma ekle"
                      style={{
                        flex: 1,
                        minWidth: 0,
                        textAlign: 'left',
                        border: 0,
                        background: '#fff',
                        padding: '8px 12px',
                        cursor: 'pointer',
                      }}
                    >
                      <div style={{ fontSize: 13, color: '#111827' }}>
                        <span style={{ color: '#2563eb', fontWeight: 700, marginRight: 6 }}>＋</span>
                        {v.label}
                      </div>
                      {v.columns && v.columns.length > 0 && (
                        <div style={{ fontSize: 11, color: '#6b7280', marginTop: 2 }}>
                          Sütunlar: {v.columns.join(' · ')}
                        </div>
                      )}
                      <div style={{ fontSize: 11, color: note ? '#15803d' : '#9ca3af', marginTop: 2, whiteSpace: 'pre-line' }}>
                        {note ?? (v.kind === 'table' ? (v.hint ?? v.example) : v.example)}
                      </div>
                      {!note && v.kind !== 'table' && v.hint && (
                        <div style={{ fontSize: 11, color: '#9ca3af', marginTop: 2 }}>{v.hint}</div>
                      )}
                    </button>
                    {v.qrShortcut && (
                      <button
                        type="button"
                        onClick={() => insert({ ...v, insertAs: 'qr' })}
                        title="QR olarak ekle"
                        style={{
                          border: 0,
                          borderLeft: '1px solid #f3f4f6',
                          background: '#fff',
                          color: '#2563eb',
                          padding: '0 8px',
                          cursor: 'pointer',
                          fontSize: 11,
                          whiteSpace: 'nowrap',
                        }}
                      >
                        QR olarak ekle
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => copy(v)}
                      title={`Kopyala: ${v.kind === 'table' ? v.key : `{${v.key}}`}`}
                      style={{
                        border: 0,
                        borderLeft: '1px solid #f3f4f6',
                        background: '#fff',
                        color: '#9ca3af',
                        padding: '0 10px',
                        cursor: 'pointer',
                        fontSize: 14,
                      }}
                    >
                      ⧉
                    </button>
                  </div>
                );
              })}
            </div>
          ))}
          {groups.length === 0 && (
            <div style={{ padding: 16, fontSize: 13, color: '#6b7280', textAlign: 'center' }}>Sonuç yok</div>
          )}
        </div>
      )}
    </div>
  );
}
