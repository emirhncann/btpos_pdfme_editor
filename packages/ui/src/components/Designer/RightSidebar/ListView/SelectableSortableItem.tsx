import React, { useContext } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { SchemaForUI } from '@pdfme/common';
import type { LayerMove } from '../../../../types.js';
import { PluginsRegistry, I18nContext } from '../../../../contexts.js';
import Item from './Item.js';
import { useMountStatus } from '../../../../hooks.js';
import { Button, theme } from 'antd';
import PluginIcon from '../../PluginIcon.js';

interface Props {
  isSelected: boolean;
  style?: React.CSSProperties;
  onSelect: (id: string, isShiftSelect: boolean) => void;
  onEdit: (id: string) => void;
  schema: SchemaForUI;
  schemas: SchemaForUI[];
  onMouseEnter: () => void;
  onMouseLeave: () => void;
  onMoveLayer?: (dir: LayerMove, schemaId?: string) => void;
}
const SelectableSortableItem = ({
  isSelected,
  style,
  onSelect,
  onEdit,
  schema,
  schemas,
  onMouseEnter,
  onMouseLeave,
  onMoveLayer,
}: Props) => {
  const { token } = theme.useToken();

  const i18n = useContext(I18nContext);
  const pluginsRegistry = useContext(PluginsRegistry);
  const { setNodeRef, listeners, isDragging, isSorting, transform, transition } = useSortable({
    id: schema.id,
  });
  const mounted = useMountStatus();
  const mountedWhileDragging = isDragging && !mounted;

  const newListeners = {
    ...listeners,
    onClick: (event: React.MouseEvent) => onSelect(schema.id, event.shiftKey),
  };

  const [pluginLabel, thisPlugin] = pluginsRegistry.findWithLabelByType(schema.type);

  let status: undefined | 'is-warning' | 'is-danger';
  if (!schema.name) {
    status = 'is-warning';
  } else if (schemas.find((s) => schema.name && s.name === schema.name && s.id !== schema.id)) {
    status = 'is-danger';
  }

  let title = i18n('edit');
  if (status === 'is-warning') {
    title = i18n('plsInputName');
  } else if (status === 'is-danger') {
    title = i18n('fieldMustUniq');
  }

  const selectedStyle = isSelected
    ? { background: token.colorPrimary, opacity: isSorting || isDragging ? 0.5 : 1 }
    : ({} as React.CSSProperties);

  return (
    <Item
      ref={setNodeRef}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      onClick={() => onEdit(schema.id)}
      icon={thisPlugin && <PluginIcon plugin={thisPlugin} label={pluginLabel} size={20} />}
      value={schema.name}
      status={status}
      title={title}
      required={schema.required}
      readOnly={schema.readOnly}
      actions={
        onMoveLayer ? (
          <span style={{ display: 'flex', gap: 4, flexShrink: 0 }} onClick={(event) => event.stopPropagation()}>
            <Button size="small" aria-label="Öne" onClick={() => onMoveLayer('forward', schema.id)}>
              Öne
            </Button>
            <Button size="small" aria-label="Arkaya" onClick={() => onMoveLayer('backward', schema.id)}>
              Arkaya
            </Button>
          </span>
        ) : undefined
      }
      style={{ ...selectedStyle, ...style }}
      dragging={isDragging}
      sorting={isSorting}
      transition={transition}
      transform={transform}
      fadeIn={mountedWhileDragging}
      listeners={newListeners}
    />
  );
};

export default SelectableSortableItem;
