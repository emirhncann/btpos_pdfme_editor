import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import type { Font, Template } from '@pdfme/common';
import { Designer } from '@pdfme/ui';
import { btposPlugins } from '@pdfme/schemas';
import { loadBtposFonts } from './lib/fonts';
import { buildSampleData, type SampleOverrides } from './lib/sampleData';
import { previewPdf } from './preview';
import { SampleDataDialog } from './SampleDataDialog';
import { isLoadMessage, postToAdmin, type LoadMessage, type TemplateType } from './protocol';
import { exportTemplateFile, parseTemplateFile } from './lib/templateTransfer';
import etiket50 from './samples/etiket-50x30-raf.json';
import satis58 from './samples/satis-58.json';
import satis80 from './samples/satis-80.json';
import { blankTemplate } from './templates';
import { insertVariable, type BtposVariable } from './insertVariable';
import { VariablesPanel } from './VariablesPanel';

const knownTypes = [
  ...new Set(Object.values(btposPlugins).map((plugin) => plugin.propPanel.defaultSchema.type)),
];

const samples: Record<string, Template> = {
  '80': satis80 as unknown as Template,
  '58': satis58 as unknown as Template,
  etiket: etiket50 as unknown as Template,
};

export function App() {
  const hostRef = useRef<HTMLDivElement>(null);
  const designerRef = useRef<Designer | null>(null);
  const fontRef = useRef<Font | null>(null);
  const baselineRef = useRef('');
  const hasDesignRef = useRef(false);
  const metaRef = useRef<{ name: string; templateType: TemplateType; triggerType?: string }>({
    name: 'Şablon',
    templateType: 'thermal',
    triggerType: 'manuel',
  });
  const fileRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState('Yükleniyor…');
  const [error, setError] = useState('');
  const [sampleOn, setSampleOn] = useState(true);
  const [sampleOpen, setSampleOpen] = useState(false);
  const [history, setHistory] = useState({ undo: 0, redo: 0 });

  useEffect(() => {
    const onHistory = (event: Event) => {
      const detail = (event as CustomEvent<{ undo: number; redo: number }>).detail;
      if (!detail) return;
      setHistory({ undo: detail.undo, redo: detail.redo });
      postToAdmin({ type: 'btpos:history', undo: detail.undo, redo: detail.redo });
    };
    window.addEventListener('btpos:history', onHistory);
    return () => window.removeEventListener('btpos:history', onHistory);
  }, []);

  useEffect(() => {
    let alive = true;
    const host = hostRef.current;
    if (!host) return;

    let pendingLoad: LoadMessage | null = null;

    const publishDirty = (template: Template) => {
      hasDesignRef.current = true;
      postToAdmin({ type: 'btpos:dirty', dirty: JSON.stringify(template) !== baselineRef.current });
    };

    const applyTemplate = (template: Template, markClean: boolean) => {
      const designer = designerRef.current;
      if (!designer) return;
      designer.updateTemplate(template);
      const current = designer.getTemplate();
      if (markClean) baselineRef.current = JSON.stringify(current);
      publishDirty(current);
    };

    const applyLoad = (message: LoadMessage) => {
      metaRef.current = {
        name: message.meta.name || 'Şablon',
        templateType: message.meta.templateType,
        triggerType: message.meta.triggerType ?? metaRef.current.triggerType,
      };
      setStatus(metaRef.current.name);
      if (!designerRef.current) {
        pendingLoad = message;
        return;
      }
      if (message.template) {
        applyTemplate(message.template, true);
      } else if (!hasDesignRef.current) {
        applyTemplate(blankTemplate(message.meta.templateType), true);
      }
    };

    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      const data = event.data as { type?: string; requestId?: string };
      if (data?.type === 'btpos:undo' || data?.type === 'btpos:redo') {
        window.dispatchEvent(new Event(data.type));
        return;
      }
      if (event.source !== window.parent) return;
      if (data?.type === 'btpos:get-template') {
        const template = designerRef.current?.getTemplate();
        if (template) {
          postToAdmin({ type: 'btpos:save', template, requestId: data.requestId });
        }
        return;
      }
      if (!isLoadMessage(event.data)) return;
      applyLoad(event.data);
    };

    window.addEventListener('message', onMessage);

    void loadBtposFonts()
      .then((font) => {
        if (!alive) return;
        fontRef.current = font;
        const initial = blankTemplate('thermal');
        const designer = new Designer({
          domContainer: host,
          template: initial,
          plugins: btposPlugins,
          options: { font, lang: 'tr', sampleData: buildSampleData(), maxZoom: 800 },
        });
        designerRef.current = designer;
        baselineRef.current = JSON.stringify(designer.getTemplate());
        designer.onChangeTemplate(publishDirty);
        if (pendingLoad) {
          const queued = pendingLoad;
          pendingLoad = null;
          applyLoad(queued);
        } else {
          setStatus('80 mm fiş');
        }
        postToAdmin({ type: 'btpos:ready' });
      })
      .catch((reason: unknown) => {
        if (!alive) return;
        setError(reason instanceof Error ? reason.message : String(reason));
      });

    return () => {
      alive = false;
      window.removeEventListener('message', onMessage);
      designerRef.current?.destroy();
      designerRef.current = null;
    };
  }, []);

  const save = () => {
    const designer = designerRef.current;
    if (!designer) return;
    const template = designer.getTemplate();
    baselineRef.current = JSON.stringify(template);
    postToAdmin({ type: 'btpos:save', template });
    postToAdmin({ type: 'btpos:dirty', dirty: false });
  };

  const preview = () => {
    const designer = designerRef.current;
    const font = fontRef.current;
    if (!designer || !font) return;
    void previewPdf(designer.getTemplate(), font).catch((reason: unknown) => {
      setError(reason instanceof Error ? reason.message : String(reason));
    });
  };

  const applySample = (on: boolean, overrides?: SampleOverrides) => {
    designerRef.current?.updateOptions({
      sampleData: on ? buildSampleData(overrides) : null,
    });
  };

  const startFromSample = (id: string) => {
    const designer = designerRef.current;
    const sample = samples[id];
    if (!designer || !sample) return;
    designer.updateTemplate(sample);
    hasDesignRef.current = true;
    postToAdmin({
      type: 'btpos:dirty',
      dirty: JSON.stringify(designer.getTemplate()) !== baselineRef.current,
    });
    setStatus(id === '58' ? 'Örnek 58 mm' : id === 'etiket' ? 'Örnek etiket 50×30' : 'Örnek 80 mm');
  };

  const exportFile = () => {
    const designer = designerRef.current;
    if (!designer) return;
    exportTemplateFile(designer.getTemplate(), {
      name: metaRef.current.name,
      templateType: metaRef.current.templateType,
      triggerType: metaRef.current.triggerType,
    });
  };

  const handleInsertVariable = (variable: BtposVariable) => {
    const designer = designerRef.current;
    if (!designer) return;
    const { template } = insertVariable(
      designer.getTemplate(),
      variable,
      btposPlugins,
      designer.getPageCursor(),
    );
    designer.updateTemplate(template);
    const current = designer.getTemplate();
    hasDesignRef.current = true;
    postToAdmin({ type: 'btpos:dirty', dirty: JSON.stringify(current) !== baselineRef.current });
  };

  const importFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    const designer = designerRef.current;
    if (!file || !designer) return;
    try {
      const text = await file.text();
      const parsed = parseTemplateFile(text, knownTypes);
      if (
        parsed.warnings.length > 0 &&
        !window.confirm(`${parsed.warnings.join('\n')}\n\nYine de içe aktarılsın mı?`)
      ) {
        return;
      }
      if (!window.confirm('Mevcut tasarım dosyadakiyle değiştirilsin mi?')) return;
      designer.updateTemplate(parsed.template);
      hasDesignRef.current = true;
      postToAdmin({ type: 'btpos:dirty', dirty: true });
      setError('');
    } catch (reason: unknown) {
      setError(reason instanceof Error ? reason.message : String(reason));
    }
  };

  return (
    <div style={{ height: '100vh', display: 'flex', flexDirection: 'column', fontFamily: 'sans-serif' }}>
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: '8px 12px',
          borderBottom: '1px solid #e5e7eb',
          background: '#fff',
        }}
      >
        <strong style={{ marginRight: 8 }}>BTPOS Şablon</strong>
        <span style={{ color: '#6b7280', fontSize: 13 }}>{status}</span>
        <button
          type="button"
          title="Son 20 hareket. Ctrl+Z"
          disabled={history.undo === 0}
          onClick={() => window.dispatchEvent(new Event('btpos:undo'))}
        >
          ↶ Geri al{history.undo > 0 ? ` (${history.undo})` : ''}
        </button>
        <button
          type="button"
          title="Ctrl+Y"
          disabled={history.redo === 0}
          onClick={() => window.dispatchEvent(new Event('btpos:redo'))}
        >
          ↷ Yinele{history.redo > 0 ? ` (${history.redo})` : ''}
        </button>
        <div style={{ flex: 1 }} />
        <label style={{ fontSize: 13 }}>
          <input
            type="checkbox"
            checked={sampleOn}
            onChange={(event) => {
              const on = event.target.checked;
              setSampleOn(on);
              applySample(on);
            }}
          />{' '}
          Örnek veri
        </label>
        <button type="button" onClick={() => setSampleOpen(true)}>
          Örnek ürün
        </button>
        <span style={{ color: '#6b7280', fontSize: 12, maxWidth: 280 }}>
          Tuvalde örnek değerler gösterilir; alana çift tıklayınca değişken adı görünür.
        </span>
        <VariablesPanel onInsert={handleInsertVariable} />
        <label style={{ fontSize: 13 }}>
          Örnekten başla{' '}
          <select
            defaultValue=""
            onChange={(event) => {
              if (event.target.value) startFromSample(event.target.value);
              event.target.value = '';
            }}
          >
            <option value="">Seçin</option>
            <option value="80">Satış fişi 80 mm</option>
            <option value="58">Satış fişi 58 mm</option>
            <option value="etiket">Raf etiketi 50×30</option>
          </select>
        </label>
        <button type="button" onClick={exportFile}>
          Dışa aktar
        </button>
        <button type="button" onClick={() => fileRef.current?.click()}>
          İçe aktar
        </button>
        <input ref={fileRef} type="file" accept=".json" hidden onChange={(event) => void importFile(event)} />
        <button type="button" onClick={preview}>
          Önizle
        </button>
        <button type="button" onClick={save}>
          Kaydet
        </button>
      </header>
      {error && (
        <div style={{ background: '#fee2e2', color: '#991b1b', padding: '6px 12px', fontSize: 13 }}>{error}</div>
      )}
      <div ref={hostRef} style={{ flex: 1, minHeight: 0 }} />
      <SampleDataDialog
        open={sampleOpen}
        onClose={() => setSampleOpen(false)}
        onApply={(overrides) => {
          setSampleOn(true);
          applySample(true, overrides);
        }}
      />
    </div>
  );
}
