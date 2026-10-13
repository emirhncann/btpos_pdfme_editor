import React, {
  useRef,
  useState,
  useContext,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
} from 'react';
import {
  cloneDeep,
  ZOOM,
  Template,
  Schema,
  SchemaForUI,
  ChangeSchemas,
  DesignerProps,
  Size,
  BasePdf,
  isBlankPdf,
  px2mm,
} from '@pdfme/common';
import { DndContext } from '@dnd-kit/core';
import RightSidebar from './RightSidebar/index.js';
import LeftSidebar from './LeftSidebar.js';
import Canvas from './Canvas/index.js';
import { RULER_HEIGHT, RIGHT_SIDEBAR_WIDTH, LEFT_SIDEBAR_WIDTH } from '../../constants.js';
import { I18nContext, OptionsContext, PluginsRegistry } from '../../contexts.js';
import {
  schemasList2template,
  uuid,
  round,
  template2SchemasList,
  getPagesScrollTopByIndex,
  changeSchemas as _changeSchemas,
  useMaxZoom,
} from '../../helper.js';
import {
  useUIPreProcessor,
  useScrollPageCursor,
  useInitEvents,
  publishHistory,
  pushHistory,
  type HistoryEntry,
} from '../../hooks.js';
import {
  createDesignerSelection,
  getDesignerSelectionPageIndex,
  getSelectedSchemaIds,
  normalizeDesignerSchemaSelectionTargets,
  type DesignerSelectSchemas,
  type DesignerSelection,
} from '../../designerSelection.js';
import Root from '../Root.js';
import ErrorScreen from '../ErrorScreen.js';
import CtlBar from '../CtlBar.js';

/**
 * When the canvas scales there is a displacement of the starting position of the dragged schema.
 * It moves left or right from the top-left corner of the drag icon depending on the scale.
 * This function calculates the adjustment needed to compensate for this displacement.
 */
const scaleDragPosAdjustment = (adjustment: number, scale: number): number => {
  if (scale > 1) return adjustment * (scale - 1);
  if (scale < 1) return adjustment * -(1 - scale);
  return 0;
};

const ZOOM_FACTOR = 1.2;
const MIN_ZOOM = 0.25;

const zoomIn = (z: number, maxZoom: number) =>
  Math.min(Math.round(z * ZOOM_FACTOR * 100) / 100, maxZoom);
const zoomOut = (z: number) => Math.max(Math.round((z / ZOOM_FACTOR) * 100) / 100, MIN_ZOOM);

const TemplateEditor = ({
  template,
  size,
  onSaveTemplate,
  onChangeTemplate,
  onPageCursorChange,
  onChangeSelection,
  onRegisterSchemaSelectionHandler,
}: Omit<DesignerProps, 'domContainer'> & {
  size: Size;
  onSaveTemplate: (t: Template) => void;
  onChangeTemplate: (t: Template) => void;
  onChangeSelection?: (selection: DesignerSelection) => void;
  onRegisterSchemaSelectionHandler?: (handler: DesignerSelectSchemas | null) => void;
} & {
  onChangeTemplate: (t: Template) => void;
  onPageCursorChange: (newPageCursor: number, totalPages: number) => void;
}) => {
  const past = useRef<HistoryEntry[]>([]);
  const future = useRef<HistoryEntry[]>([]);
  const revision = useRef(0);
  const canvasRef = useRef<HTMLDivElement>(null);
  const paperRefs = useRef<HTMLDivElement[]>([]);

  const i18n = useContext(I18nContext);
  const pluginsRegistry = useContext(PluginsRegistry);
  const options = useContext(OptionsContext);
  const maxZoom = useMaxZoom();

  const [hoveringSchemaId, setHoveringSchemaId] = useState<string | null>(null);
  const [activeElements, setActiveElements] = useState<HTMLElement[]>([]);
  const [schemasList, setSchemasList] = useState<SchemaForUI[][]>([[]] as SchemaForUI[][]);
  const [pageCursor, setPageCursor] = useState(0);
  const [localBasePdf, setLocalBasePdf] = useState<BasePdf>(template.basePdf);
  const schemasListRef = useRef(schemasList);
  const basePdfRef = useRef(localBasePdf);
  schemasListRef.current = schemasList;
  basePdfRef.current = localBasePdf;
  const currentTemplate = useMemo<Template>(
    () => ({ ...template, basePdf: localBasePdf }),
    [template, localBasePdf],
  );
  const [zoomLevel, setZoomLevel] = useState(options.zoomLevel ?? 1);
  const [sidebarOpen, setSidebarOpen] = useState(options.sidebarOpen ?? true);
  const [canvasHeight, setCanvasHeight] = useState(0);
  const [prevTemplate, setPrevTemplate] = useState<Template | null>(null);

  const { backgrounds, pageSizes, scale, error, refresh } = useUIPreProcessor({
    template: currentTemplate,
    size,
    zoomLevel,
    maxZoom,
  });

  const getElementsByIds = (ids: string[]) =>
    ids
      .map((id) => document.getElementById(id))
      .filter((element): element is HTMLElement => element instanceof HTMLElement);

  const onEdit = (targets: Array<HTMLElement | null | undefined>) => {
    setActiveElements(
      targets.filter((target): target is HTMLElement => target instanceof HTMLElement),
    );
    setHoveringSchemaId(null);
  };

  const selectSchemas: DesignerSelectSchemas = useCallback(
    (targets, options = {}) => {
      const normalizedTargets = normalizeDesignerSchemaSelectionTargets(targets);
      if (normalizedTargets.length === 0) {
        onEditEnd();
        return;
      }

      const targetPageIndex = getDesignerSelectionPageIndex(
        normalizedTargets,
        pageCursor,
        options,
      );
      const targetSchemas = schemasList[targetPageIndex] ?? [];
      const selectedSchemaIds = getSelectedSchemaIds({
        pageIndex: targetPageIndex,
        schemas: targetSchemas,
        targets: normalizedTargets,
      });

      const editSelectedSchemas = () => onEdit(getElementsByIds(selectedSchemaIds));
      if (selectedSchemaIds.length === 0) {
        onEditEnd();
        return;
      }

      if (targetPageIndex !== pageCursor) {
        setPageCursor(targetPageIndex);
        onPageCursorChange(targetPageIndex, schemasList.length);
        if (options.scroll !== false && canvasRef.current) {
          canvasRef.current.scrollTop = getPagesScrollTopByIndex(
            pageSizes,
            targetPageIndex,
            scale,
          );
        }
        setTimeout(editSelectedSchemas);
        return;
      }

      editSelectedSchemas();
    },
    [pageCursor, pageSizes, scale, schemasList, onPageCursorChange],
  );

  useEffect(() => {
    onRegisterSchemaSelectionHandler?.(selectSchemas);
    return () => onRegisterSchemaSelectionHandler?.(null);
  }, [onRegisterSchemaSelectionHandler, selectSchemas]);

  useEffect(() => {
    onChangeSelection?.(
      createDesignerSelection({
        activeSchemaIds: activeElements.map((element) => element.id),
        pageIndex: pageCursor,
        schemasList,
      }),
    );
  }, [activeElements, onChangeSelection, pageCursor, schemasList]);

  const onEditEnd = () => {
    setActiveElements([]);
    setHoveringSchemaId(null);
  };

  useEffect(() => {
    if (typeof options.zoomLevel === 'number') {
      setZoomLevel(options.zoomLevel);
    }
  }, [options.zoomLevel]);

  useEffect(() => {
    if (typeof options.sidebarOpen === 'boolean') {
      setSidebarOpen(options.sidebarOpen);
    }
  }, [options.sidebarOpen]);

  /** Sayfa tuvalin yaklaşık %80'ini kaplayacak zoom. Rulo fişte yalnız genişlik. */
  const fitZoom = useCallback(() => {
    const bp = localBasePdf;
    if (!isBlankPdf(bp)) return 1;
    const viewW = sidebarOpen
      ? size.width - LEFT_SIDEBAR_WIDTH - RIGHT_SIDEBAR_WIDTH
      : size.width - LEFT_SIDEBAR_WIDTH;
    const viewH = size.height - RULER_HEIGHT * ZOOM;
    const availW = viewW * 0.8;
    const availH = viewH * 0.8;
    const paperW = bp.width * ZOOM;
    const paperH = bp.height * ZOOM;
    if (paperW <= 0 || paperH <= 0 || availW <= 0 || availH <= 0) return 1;
    const cap = (view: number, paper: number) => (view / paper > 1 ? 1 : view / paper);
    const internal = Math.min(cap(size.width, paperW), cap(size.height - RULER_HEIGHT, paperH));
    const desired =
      bp.height >= 200 ? availW / paperW : Math.min(availW / paperW, availH / paperH);
    const z = internal > 0.01 ? desired / internal : desired;
    return Math.min(Math.max(Math.round(z * 100) / 100, MIN_ZOOM), maxZoom);
  }, [localBasePdf, maxZoom, sidebarOpen, size]);

  const fittedPaper = useRef('');
  useEffect(() => {
    if (size.width < 80 || size.height < 80) return;
    const paper = isBlankPdf(localBasePdf)
      ? `${localBasePdf.width}x${localBasePdf.height}`
      : 'file';
    if (fittedPaper.current === paper) return;
    fittedPaper.current = paper;
    setZoomLevel(fitZoom());
  }, [fitZoom, localBasePdf, size.height, size.width]);

  // Ctrl+Tekerlek ve Ctrl+=/- ile zoom
  useEffect(() => {
    const handleWheel = (e: WheelEvent) => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      setZoomLevel((prev) => (e.deltaY < 0 ? zoomIn(prev, maxZoom) : zoomOut(prev)));
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (!e.ctrlKey) return;
      if (e.key === '=' || e.key === '+') {
        e.preventDefault();
        setZoomLevel((prev) => zoomIn(prev, maxZoom));
      } else if (e.key === '-') {
        e.preventDefault();
        setZoomLevel((prev) => zoomOut(prev));
      } else if (e.key === '0') {
        e.preventDefault();
        setZoomLevel(fitZoom());
      }
    };

    const canvasEl = canvasRef.current;
    canvasEl?.addEventListener('wheel', handleWheel, { passive: false });
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      canvasEl?.removeEventListener('wheel', handleWheel);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [fitZoom, maxZoom]);

  useScrollPageCursor({
    ref: canvasRef,
    pageSizes,
    scale,
    pageCursor,
    onChangePageCursor: (p) => {
      setPageCursor(p);
      onPageCursorChange(p, schemasList.length);
      onEditEnd();
    },
  });

  useLayoutEffect(() => {
    const updateHeight = () => {
      setCanvasHeight(canvasRef.current ? canvasRef.current.clientHeight : 0);
    };
    updateHeight();

    if (typeof ResizeObserver === 'function' && canvasRef.current) {
      const observer = new ResizeObserver(updateHeight);
      observer.observe(canvasRef.current);
      return () => observer.disconnect();
    }
    return undefined;
  }, [scale]);

  const commitSchemas = useCallback(
    (newSchemas: SchemaForUI[]) => {
      const currentList = schemasListRef.current;
      const currentPage = currentList[pageCursor] ?? [];
      if (JSON.stringify(currentPage) === JSON.stringify(newSchemas)) return;
      revision.current += 1;
      future.current = [];
      pushHistory(past.current, {
        schemas: cloneDeep(currentPage),
        basePdf: cloneDeep(basePdfRef.current),
      });
      const _schemasList = cloneDeep(currentList);
      _schemasList[pageCursor] = newSchemas;
      schemasListRef.current = _schemasList;
      setSchemasList(_schemasList);
      onChangeTemplate(schemasList2template(_schemasList, basePdfRef.current));
      publishHistory(past.current.length, future.current.length);
    },
    [pageCursor, onChangeTemplate],
  );

  const removeSchemas = useCallback(
    (ids: string[]) => {
      commitSchemas(schemasList[pageCursor].filter((schema) => !ids.includes(schema.id)));
      onEditEnd();
    },
    [schemasList, pageCursor, commitSchemas],
  );

  const changeSchemas: ChangeSchemas = useCallback(
    (objs) => {
      _changeSchemas({
        objs,
        schemas: schemasListRef.current[pageCursor],
        basePdf: basePdfRef.current,
        pluginsRegistry,
        pageSize: pageSizes[pageCursor],
        commitSchemas,
      });
    },
    [commitSchemas, pageCursor, schemasList, pluginsRegistry, pageSizes, localBasePdf],
  );

  useInitEvents({
    pageCursor,
    pageSizes,
    activeElements,
    template: currentTemplate,
    schemasList,
    schemasListRef,
    basePdfRef,
    setBasePdf: setLocalBasePdf,
    revision,
    changeSchemas,
    commitSchemas,
    onChangeTemplate,
    removeSchemas,
    onSaveTemplate,
    past,
    future,
    setSchemasList,
    onEdit,
    onEditEnd,
  });

  const onChangeBasePdf = useCallback(
    (newBasePdf: BasePdf) => {
      if (JSON.stringify(basePdfRef.current) === JSON.stringify(newBasePdf)) return;
      revision.current += 1;
      future.current = [];
      pushHistory(past.current, {
        schemas: cloneDeep(schemasListRef.current[pageCursor] ?? []),
        basePdf: cloneDeep(basePdfRef.current),
      });
      basePdfRef.current = newBasePdf;
      setLocalBasePdf(newBasePdf);
      const newTemplate = schemasList2template(schemasListRef.current, newBasePdf);
      onChangeTemplate(newTemplate);
      publishHistory(past.current.length, future.current.length);
      void refresh(newTemplate);
    },
    [pageCursor, onChangeTemplate, refresh],
  );

  const updateTemplate = useCallback(
    async (newTemplate: Template, preservePage = false) => {
      const rev = revision.current;
      const sl = await template2SchemasList(newTemplate);
      if (rev !== revision.current) return;
      schemasListRef.current = sl;
      setSchemasList(sl);
      onEditEnd();
      if (!preservePage) {
        setPageCursor(0);
        if (canvasRef.current?.scroll) {
          canvasRef.current.scroll({ top: 0, behavior: 'smooth' });
        }
      } else {
        setPageCursor((prev) => {
          const clamped = Math.min(prev, sl.length - 1);
          if (clamped !== prev && canvasRef.current) {
            canvasRef.current.scroll({
              top: getPagesScrollTopByIndex(pageSizes, clamped, scale),
              behavior: 'smooth',
            });
          }
          return clamped;
        });
      }
    },
    [pageSizes, scale],
  );

  const addSchema = (defaultSchema: Schema) => {
    const pageSize = pageSizes[pageCursor];

    const newSchemaName = (prefix: string) => {
      let index = schemasList.reduce((acc, page) => acc + page.length, 1);
      let newName = prefix + index;
      while (schemasList.some((page) => page.find((s) => s.name === newName))) {
        index++;
        newName = prefix + index;
      }
      return newName;
    };
    const clamp = (min: number, value: number, max: number) =>
      Math.min(Math.max(min, value), max);

    const s = {
      id: uuid(),
      ...defaultSchema,
      name: newSchemaName(i18n('field')),
      position: {
        x: clamp(0, defaultSchema.position.x, pageSize.width - defaultSchema.width),
        y: clamp(0, defaultSchema.position.y, pageSize.height - defaultSchema.height),
      },
      required: defaultSchema.readOnly
        ? false
        : options.requiredByDefault || defaultSchema.required || false,
    } as SchemaForUI;

    if (defaultSchema.position.y === 0) {
      const paper = paperRefs.current[pageCursor];
      const rectTop = paper ? paper.getBoundingClientRect().top : 0;
      s.position.y = rectTop > 0 ? 0 : pageSizes[pageCursor].height / 2;
    }

    commitSchemas(schemasList[pageCursor].concat(s));
    setTimeout(() => onEdit([document.getElementById(s.id)]));
  };

  const onSortEnd = (sortedSchemas: SchemaForUI[]) => {
    commitSchemas(sortedSchemas);
  };

  type LayerMove = 'front' | 'back' | 'forward' | 'backward';

  const moveLayer = useCallback(
    (dir: LayerMove, schemaId?: string) => {
      const ids = schemaId ? [schemaId] : activeElements.map((ae) => ae.id);
      const list = schemasListRef.current[pageCursor] ?? [];
      if (ids.length === 0 || list.length < 2) return;
      const isSel = (s: SchemaForUI) => ids.includes(s.id);

      let next: SchemaForUI[];
      if (dir === 'front') {
        next = [...list.filter((s) => !isSel(s)), ...list.filter(isSel)];
      } else if (dir === 'back') {
        next = [...list.filter(isSel), ...list.filter((s) => !isSel(s))];
      } else if (dir === 'forward') {
        next = [...list];
        for (let i = next.length - 2; i >= 0; i--) {
          if (isSel(next[i]) && !isSel(next[i + 1])) [next[i], next[i + 1]] = [next[i + 1], next[i]];
        }
      } else {
        next = [...list];
        for (let i = 1; i < next.length; i++) {
          if (isSel(next[i]) && !isSel(next[i - 1])) [next[i], next[i - 1]] = [next[i - 1], next[i]];
        }
      }
      if (next.every((s, i) => s.id === list[i].id)) return;
      commitSchemas(next);
    },
    [activeElements, schemasList, pageCursor, commitSchemas],
  );

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.altKey) return;
      const target = e.target;
      if (
        target instanceof HTMLElement &&
        (target.isContentEditable ||
          target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }
      if ((e.ctrlKey || e.metaKey) && (e.key === ']' || e.key === '}' || e.code === 'BracketRight')) {
        e.preventDefault();
        moveLayer(e.shiftKey ? 'front' : 'forward');
      }
      if ((e.ctrlKey || e.metaKey) && (e.key === '[' || e.key === '{' || e.code === 'BracketLeft')) {
        e.preventDefault();
        moveLayer(e.shiftKey ? 'back' : 'backward');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [moveLayer]);

  const onChangeHoveringSchemaId = (id: string | null) => {
    setHoveringSchemaId(id);
  };

  const updatePage = async (sl: SchemaForUI[][], newPageCursor: number) => {
    setPageCursor(newPageCursor);
    const newTemplate = schemasList2template(sl, localBasePdf);
    onChangeTemplate(newTemplate);
    await updateTemplate(newTemplate, true);
    void refresh(newTemplate);

    // Notify page change with updated total pages
    onPageCursorChange(newPageCursor, sl.length);

    // Use setTimeout to update scroll position after render
    setTimeout(() => {
      if (canvasRef.current) {
        canvasRef.current.scrollTop = getPagesScrollTopByIndex(pageSizes, newPageCursor, scale);
      }
    }, 0);
  };

  const handleRemovePage = () => {
    if (pageCursor === 0) return;
    if (!window.confirm(i18n('removePageConfirm'))) return;

    const _schemasList = cloneDeep(schemasList);
    _schemasList.splice(pageCursor, 1);
    void updatePage(_schemasList, pageCursor - 1);
  };

  const handleAddPageAfter = () => {
    const _schemasList = cloneDeep(schemasList);
    _schemasList.splice(pageCursor + 1, 0, []);
    void updatePage(_schemasList, pageCursor + 1);
  };

  if (prevTemplate !== template) {
    setPrevTemplate(template);
    setLocalBasePdf(template.basePdf);
    void updateTemplate(template, true);
  }

  const canvasWidth = size.width - LEFT_SIDEBAR_WIDTH;
  const sizeExcSidebars = {
    width: sidebarOpen ? canvasWidth - RIGHT_SIDEBAR_WIDTH : canvasWidth,
    height: size.height,
  };

  if (error) {
    // Pass the error directly to ErrorScreen
    return <ErrorScreen size={size} error={error} />;
  }
  const pageManipulation = isBlankPdf(localBasePdf)
    ? { addPageAfter: handleAddPageAfter, removePage: handleRemovePage }
    : {};

  return (
    <Root size={size} scale={scale}>
      <DndContext
        onDragEnd={(event) => {
          // Triggered after a schema is dragged & dropped from the left sidebar.
          if (!event.active) return;
          const active = event.active;
          const pageRect = paperRefs.current[pageCursor].getBoundingClientRect();

          const dragStartLeft = active.rect.current.initial?.left || 0;
          const dragStartTop = active.rect.current.initial?.top || 0;

          const canvasLeftOffsetFromPageCorner =
            pageRect.left - dragStartLeft + scaleDragPosAdjustment(20, scale);
          const canvasTopOffsetFromPageCorner = pageRect.top - dragStartTop;

          const moveY = (event.delta.y - canvasTopOffsetFromPageCorner) / scale;
          const moveX = (event.delta.x - canvasLeftOffsetFromPageCorner) / scale;

          const position = {
            x: round(px2mm(Math.max(0, moveX)), 2),
            y: round(px2mm(Math.max(0, moveY)), 2),
          };

          addSchema({ ...(active.data.current as Schema), position });
        }}
        onDragStart={onEditEnd}
      >
        <LeftSidebar height={canvasHeight} scale={scale} basePdf={localBasePdf} />

        <div
          style={{
            position: 'absolute',
            width: canvasWidth,
            marginLeft: LEFT_SIDEBAR_WIDTH,
          }}
        >
          <CtlBar
            size={sizeExcSidebars}
            pageCursor={pageCursor}
            pageNum={schemasList.length}
            setPageCursor={(p) => {
              if (!canvasRef.current) return;
              // Update scroll position and state
              canvasRef.current.scrollTop = getPagesScrollTopByIndex(pageSizes, p, scale);
              setPageCursor(p);
              onPageCursorChange(p, schemasList.length);
              onEditEnd();
            }}
            zoomLevel={zoomLevel}
            setZoomLevel={setZoomLevel}
            onZoomIn={() => setZoomLevel((prev) => zoomIn(prev, maxZoom))}
            onZoomOut={() => setZoomLevel((prev) => zoomOut(prev))}
            onFit={() => setZoomLevel(fitZoom())}
            {...pageManipulation}
          />

          <RightSidebar
            hoveringSchemaId={hoveringSchemaId}
            onChangeHoveringSchemaId={onChangeHoveringSchemaId}
            height={canvasHeight}
            size={size}
            pageSize={pageSizes[pageCursor] ?? []}
            basePdf={localBasePdf}
            onChangeBasePdf={onChangeBasePdf}
            activeElements={activeElements}
            schemasList={schemasList}
            schemas={schemasList[pageCursor] ?? []}
            changeSchemas={changeSchemas}
            onSortEnd={onSortEnd}
            onEdit={(id) => {
              const editingElem = document.getElementById(id);
              if (editingElem) {
                onEdit([editingElem]);
              }
            }}
            onEditEnd={onEditEnd}
            deselectSchema={onEditEnd}
            sidebarOpen={sidebarOpen}
            setSidebarOpen={setSidebarOpen}
            onMoveLayer={moveLayer}
          />

          <Canvas
            ref={canvasRef}
            paperRefs={paperRefs}
            basePdf={localBasePdf}
            hoveringSchemaId={hoveringSchemaId}
            onChangeHoveringSchemaId={onChangeHoveringSchemaId}
            height={size.height - RULER_HEIGHT * ZOOM}
            pageCursor={pageCursor}
            scale={scale}
            size={sizeExcSidebars}
            pageSizes={pageSizes}
            backgrounds={backgrounds}
            activeElements={activeElements}
            schemasList={schemasList}
            changeSchemas={changeSchemas}
            removeSchemas={removeSchemas}
            sidebarOpen={sidebarOpen}
            onEdit={onEdit}
          />
        </div>
      </DndContext>
    </Root>
  );
};

export default TemplateEditor;
