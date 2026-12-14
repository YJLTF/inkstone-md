export interface FileEntry {
  name: string;
  path: string;
  is_dir: boolean;
  is_open: boolean;
  children?: FileEntry[];
  parent?: string;
}

export interface Tab {
  id: string;
  name: string;
  path: string | null;
  content: string;
  saved: boolean;
  /** 原始文件换行风格:content 统一为 LF 编辑,保存时按此还原 */
  eol: 'lf' | 'crlf';
}

/** 搜索命中(编辑器镜像层高亮用,content 内的字符偏移) */
export interface SearchHit {
  start: number;
  end: number;
  current: boolean;
}

export interface Heading {
  level: number;
  text: string;
  line: number;
}

export type ThemeName = 'inkstone' | 'github' | 'onedark' | 'typora';

export interface ThemeOption {
  value: ThemeName;
  label: string;
  forceDark?: boolean;
}

export type ViewMode = 'edit' | 'split' | 'preview';

export type SidebarMode = 'tree' | 'outline' | 'recent' | 'assets';

export interface ContextMenuState {
  visible: boolean;
  x: number;
  y: number;
  target: FileEntry | null;
  parentPath: string | null;
  rootKind: TreeRootKind | null;
}

export interface RenamingState {
  active: boolean;
  path: string;
  originalName: string;
  input: string;
}

export interface DocumentAsset {
  raw: string;
  name: string;
  relative: string;
  resolved: string;
  exists: boolean;
}

export type ImageAlign = 'left' | 'center' | 'right';

export type TreeRootKind = 'library' | 'external';

export interface TreeRoot {
  kind: TreeRootKind;
  path: string;
  label: string;
  entries: FileEntry[];
  loading?: boolean;
  invalid?: boolean;
  is_open?: boolean;
}
