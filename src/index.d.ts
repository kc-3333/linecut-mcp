export {
  buildComponentFilename,
  executeTool,
  executeToolAsync,
  MCP_TOOL_DEFINITIONS,
  OPENAI_TOOL_SCHEMAS,
} from './tools.js';

export type {
  BatchGetIconsArgs,
  BatchGetIconsData,
  BrandColorMode,
  CategorySummary,
  ComponentFormat,
  ComposeLogoArgs,
  ComposeLogoData,
  ComposeLogoIconUsed,
  FreeIconStyle,
  GetIconComponentArgs,
  GetIconComponentData,
  GetIconSvgArgs,
  GetIconSvgData,
  IconFamily,
  IconStyle,
  JsonSchemaObject,
  Legibility16pxReport,
  ListCategoriesData,
  LogoLayout,
  McpToolDefinition,
  OpenAiToolSchema,
  ProIconStyle,
  ProSearchItem,
  ProSearchToolData,
  ProStatusData,
  RenderedComponentRecord,
  SearchIconMatch,
  SearchIconsArgs,
  SearchIconsResult,
  ToolFailure,
  ToolName,
  ToolResult,
  ToolSuccess,
} from './tools.js';

import type {
  BrandColorMode,
  CategorySummary,
  ComponentFormat,
  ComposeLogoArgs,
  ComposeLogoData,
  FreeIconStyle,
  IconFamily,
  IconStyle,
  Legibility16pxReport,
  LogoLayout,
  ProIconStyle,
  ProSearchItem,
  ProStatusData,
  SearchIconsResult,
  ToolResult,
} from './tools.js';

export type SvgNode = readonly [tag: string, attrs: Record<string, string | number>];

export interface FreeIconRecord {
  n: string;
  c: string;
  p: SvgNode[];
  f?: SvgNode[];
  cp?: SvgNode[];
  s?: string;
  m?: string;
  k?: string;
  v?: number;
  sf?: number;
  or?: number;
}

export interface SearchIconsOptions {
  query?: string;
  category?: string;
  limit?: number;
}

export interface ResolveGeometryOptions {
  style?: FreeIconStyle | string;
  strokeWidth?: number;
  brandColorMode?: BrandColorMode;
}

export interface ResolvedIconGeometry {
  viewBoxSize: number;
  nodes: SvgNode[];
  paintMode: 'stroke' | 'fill';
  strokeWidth: number;
  isBrandColor: boolean;
  solidMaskFillCutouts?: SvgNode[];
  solidMaskRestoreFills?: SvgNode[];
  solidMaskCutoutNodes?: SvgNode[];
  solidExteriorNodes?: SvgNode[];
  solidMaskStrokeWidth?: number;
}

export interface RenderIconSvgOptions {
  style?: FreeIconStyle | string;
  size?: number;
  strokeWidth?: number;
  color?: string;
  brandColorMode?: BrandColorMode;
}

export interface RenderIconComponentOptions extends RenderIconSvgOptions {
  format?: ComponentFormat | string;
}

export interface WrapSvgAsComponentOptions {
  name?: string;
  format?: ComponentFormat | string;
  size?: number;
}

export const SUPPORTED_COMPONENT_FORMATS: ReadonlyArray<ComponentFormat>;

export function escapeXmlAttr(value: unknown): string;
export function formatIconLabel(slug: string): string;
export function getIconByName(name: string): FreeIconRecord | null;
export function listCategories(): CategorySummary[];
export function renderIconComponent(
  icon: FreeIconRecord,
  options?: RenderIconComponentOptions
): string;
export function renderIconSvg(
  icon: FreeIconRecord,
  options?: RenderIconSvgOptions
): string;
export function resolveFreeIconGeometry(
  icon: FreeIconRecord,
  options?: ResolveGeometryOptions
): ResolvedIconGeometry;
export function searchIcons(options?: SearchIconsOptions): SearchIconsResult;
export function suggestIconSlugs(query: string, limit?: number): string[];
export function toPascalComponentName(slug: string): string;
export function wrapSvgAsComponent(
  rawSvg: string,
  options?: WrapSvgAsComponentOptions
): string;

export interface ProSearchOptions {
  query?: string;
  category?: string;
  tier?: 'all' | 'free' | 'pro' | string;
  limit?: number;
}

export interface ProSearchResponse {
  ok?: boolean;
  totalMatches?: number;
  count?: number;
  items?: ProSearchItem[];
  [key: string]: unknown;
}

export interface ProRenderRequestItem {
  name: string;
  style?: IconStyle | string;
  size?: number;
  strokeWidth?: number;
  color?: string;
  secondaryColor?: string;
  brandColorMode?: BrandColorMode;
  family?: IconFamily;
}

export interface ProRenderedIcon {
  name: string;
  label?: string;
  category: string;
  tier?: string;
  style: IconStyle;
  size?: number;
  svg: string;
}

export interface ProRenderResponse {
  tier: string | null;
  results: ProRenderedIcon[];
  missing: string[];
}

export const ALL_ICON_STYLES: ReadonlyArray<IconStyle>;
export const PRO_STYLES: ReadonlyArray<ProIconStyle>;
export function __clearProSessionCacheForTests(): void;
export function getProStatus(): Promise<ProStatusData>;
export function hasProApiKey(): boolean;
export function isProStyle(style?: string | null): style is ProIconStyle;
export function renderProIcons(items: ReadonlyArray<ProRenderRequestItem>): Promise<ProRenderResponse>;
export function resolveProApiBase(): string;
export function searchProIcons(options?: ProSearchOptions): Promise<ProSearchResponse>;

export type PromptName =
  | 'upgrade_project_icons'
  | 'replace_emojis_with_icons'
  | 'ui_state_pair'
  | 'brand_my_app'
  | 'scaffold_icon_set';

export interface McpPromptArgument {
  name: string;
  description: string;
  required: boolean;
}

export interface McpPromptDefinition {
  name: PromptName;
  description: string;
  arguments: McpPromptArgument[];
}

export interface PromptMessage {
  role: 'user';
  content: {
    type: 'text';
    text: string;
  };
}

export interface PromptResultData {
  description: string;
  messages: PromptMessage[];
}

export const MCP_PROMPT_DEFINITIONS: ReadonlyArray<McpPromptDefinition>;
export function getPrompt(
  name: PromptName | string,
  rawArgs?: Record<string, unknown>
): ToolResult<PromptResultData>;

export interface ProofSheetUrlOptions {
  primaryIcon: string;
  secondaryIcon?: string;
  brandName?: string;
  layout?: LogoLayout | string;
  style?: FreeIconStyle;
  fgColor?: string;
  bgColor?: string;
  accentColor?: string;
}

export type ComposeLogoOptions = ComposeLogoArgs;

export const SUPPORTED_LOGO_LAYOUTS: ReadonlyArray<LogoLayout>;
export function assessLegibility16px(
  primaryResolved: ResolvedIconGeometry,
  secondaryResolved?: ResolvedIconGeometry | null,
  layout?: LogoLayout | string
): Legibility16pxReport;
export function buildProofSheetUrl(options: ProofSheetUrlOptions): string;
export function composeLogo(options: ComposeLogoOptions): ToolResult<ComposeLogoData>;

export function startMcpServer(): void;
