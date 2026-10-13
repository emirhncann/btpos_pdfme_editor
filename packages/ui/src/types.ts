import type { SchemaForUI, Size, ChangeSchemas, BasePdf } from '@pdfme/common';

export type LayerMove = 'front' | 'back' | 'forward' | 'backward';

export type SidebarProps = {
  height: number;
  hoveringSchemaId: string | null;
  onChangeHoveringSchemaId: (id: string | null) => void;
  size: Size;
  pageSize: Size;
  basePdf: BasePdf;
  onChangeBasePdf: (basePdf: BasePdf) => void;
  activeElements: HTMLElement[];
  schemas: SchemaForUI[];
  schemasList: SchemaForUI[][];
  onSortEnd: (sortedSchemas: SchemaForUI[]) => void;
  onEdit: (id: string) => void;
  onEditEnd: () => void;
  changeSchemas: ChangeSchemas;
  deselectSchema: () => void;
  sidebarOpen: boolean;
  setSidebarOpen: (sidebarOpen: boolean) => void;
  onMoveLayer: (dir: LayerMove, schemaId?: string) => void;
};
