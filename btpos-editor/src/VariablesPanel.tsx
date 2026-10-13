import { useEffect, useRef, useState } from 'react';
import { BTPOS_VARIABLES, type VariableKind } from './btposVariables';

export function VariablesPanel() {
  const [open, setOpen] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);

  const copyVariable = (key: string, kind: VariableKind) => {
    const text = kind === 'table' ? key : `{${key}}`;
    void navigator.clipboard.writeText(text).then(() => {
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1500);
    });
  };

  return (
    <div ref={panelRef} style={{ position: 'relative' }}>
      <button type="button" onClick={() => setOpen((value) => !value)}>
        Değişkenler
      </button>
      {open && (
        <div
          style={{
            position: 'absolute',
            top: 'calc(100% + 4px)',
            left: 0,
            zIndex: 20,
            width: 320,
            maxHeight: 420,
            overflow: 'auto',
            background: '#fff',
            border: '1px solid #e5e7eb',
            borderRadius: 8,
            boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
          }}
        >
          <div style={{ padding: '8px 12px', fontSize: 12, color: '#6b7280', background: '#f9fafb' }}>
            Tıklayınca kopyalanır. Metin alanına {'{sales.receipt_no}'} biçiminde yapıştırın.
          </div>
          {BTPOS_VARIABLES.map((group) => (
            <div key={group.table}>
              <div
                style={{
                  padding: '6px 12px',
                  fontSize: 11,
                  fontWeight: 700,
                  color: '#4b5563',
                  background: '#f3f4f6',
                }}
              >
                {group.label}
              </div>
              {group.variables.map((variable) => (
                <button
                  key={variable.key}
                  type="button"
                  onClick={() => copyVariable(variable.key, variable.kind)}
                  style={{
                    display: 'block',
                    width: '100%',
                    textAlign: 'left',
                    border: 0,
                    borderBottom: '1px solid #f3f4f6',
                    background: '#fff',
                    padding: '8px 12px',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ fontSize: 13, color: '#111827' }}>{variable.label}</div>
                  <div style={{ fontSize: 11, color: copiedKey === variable.key ? '#15803d' : '#9ca3af' }}>
                    {copiedKey === variable.key ? 'Kopyalandı' : variable.example}
                  </div>
                </button>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
