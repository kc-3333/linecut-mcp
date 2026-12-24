export type FreeIconStyle = 'outline' | 'filled';

export type ProIconStyle =
  | 'utility'
  | 'sharp'
  | 'thin'
  | 'bold'
  | 'duotone'
  | 'bulk'
  | 'twotone'
  | 'solid'
  | 'glass'
  | 'pixel';

export type IconStyle = FreeIconStyle | ProIconStyle;

export type ComponentFormat =
  | 'svg'
  | 'html'
  | 'react'
  | 'vue'
  | 'svelte'
  | 'rust-leptos'
  | 'rust-dioxus'
  | 'go-templ'
  | 'flutter'
  | 'swift'
  | 'python';

export type BrandColorMode = 'mono' | 'color';

export type IconFamily = 'precision-geometric' | 'soft-squircle';

export type LogoLayout = 'mark' | 'lockup' | 'badge' | 'container' | 'knockout';

export type ToolName =
  | 'search_icons'
  | 'get_icon_svg'
  | 'get_icon_component'
  | 'batch_get_icons'
  | 'list_categories'
  | 'compose_logo'
  | 'pro_status';

export interface ToolSuccess<T> {
  ok: true;
  data: T;
}

export interface ToolFailure {
  ok: false;
  error: string;
}

export type ToolResult<T> = ToolSuccess<T> | ToolFailure;

export interface JsonSchemaObject {
  type: 'object';
  required?: string[];
  properties: Record<string, unknown>;
  additionalProperties?: boolean;
}

export interface McpToolDefinition {
  name: ToolName;
  description: string;
  inputSchema: JsonSchemaObject;
}

export interface OpenAiToolSchema {
  type: 'function';
  function: {
    name: ToolName;
    description: string;
    parameters: JsonSchemaObject;
  };
}

export interface CategorySummary {
  name: string;
  count: number;
}

export interface SearchIconMatch {
  name: string;
  label: string;
  category: string;
  styles: FreeIconStyle[];
  hasBrandColor?: boolean;
}

export interface SearchIconsResult {
  totalMatches: number;
  icons: SearchIconMatch[];
  more: string;
}

export interface ProSearchItem {
  name: string;
  label?: string;
  category?: string;
  tier?: string;
  ticker?: string;
  styles?: ReadonlyArray<IconStyle>;
  [key: string]: unknown;
}

export interface ProSearchToolData {
  totalMatches: number;
  icons: ProSearchItem[];
  source: 'pro-api';
  more: string;
}

export interface ProStatusData {
  ok?: boolean;
  tier?: string;
  styles?: ReadonlyArray<IconStyle>;
  catalog?: {
    freeCount?: number;
    proCount?: number;
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

export interface ListCategoriesData {
  categories: CategorySummary[];
  fullStudioUrl: string;
}

export interface GetIconSvgData {
  name: string;
  category: string;
  style: IconStyle;
  tier?: string;
  brandColorMode: BrandColorMode;
  svg: string;
  editInStudioUrl: string;
}

export interface GetIconComponentData {
  name: string;
  category: string;
  format: ComponentFormat;
  style?: IconStyle;
  tier?: string;
  code: string;
}

export interface RenderedComponentRecord {
  name: string;
  category: string;
  tier?: string;
  componentName: string;
  filename: string;
  code: string;
}

export interface BatchGetIconsData {
  format: ComponentFormat;
  style: IconStyle;
  count: number;
  icons: RenderedComponentRecord[];
  missing: string[];
  suggestions?: Record<string, string[]>;
  fullStudioUrl: string;
}

export interface Legibility16pxReport {
  score: number;
  pass: boolean;
  totalNodes: number;
  totalSegments: number;
  warnings: string[];
}

export interface ComposeLogoIconUsed {
  name: string;
  category: string;
  source: string;
}

export interface ComposeLogoData {
  svg: string;
  proofSheetUrl: string;
  layout: LogoLayout;
  style: FreeIconStyle;
  legibility16px: Legibility16pxReport;
  iconsUsed: ComposeLogoIconUsed[];
  attributionNotice: string;
}

export interface SearchIconsArgs {
  query?: string;
  category?: string;
  includePro?: boolean;
  tier?: 'all' | 'free' | 'pro';
  limit?: number;
}

export interface GetIconSvgArgs {
  name: string;
  style?: IconStyle | string;
  size?: number;
  strokeWidth?: number;
  color?: string;
  secondaryColor?: string;
  brandColorMode?: BrandColorMode;
  family?: IconFamily;
}

export interface GetIconComponentArgs extends GetIconSvgArgs {
  format?: ComponentFormat | string;
}

export interface BatchGetIconsArgs {
  names: ReadonlyArray<string>;
  format?: ComponentFormat | string;
  style?: IconStyle | string;
  size?: number;
  strokeWidth?: number;
  color?: string;
  secondaryColor?: string;
  brandColorMode?: BrandColorMode;
  family?: IconFamily;
}

export interface ComposeLogoArgs {
  primaryIcon: string;
  secondaryIcon?: string;
  brandName?: string;
  layout?: LogoLayout | string;
  style?: FreeIconStyle;
  fgColor?: string;
  bgColor?: string;
  accentColor?: string;
  size?: number;
  strokeWidth?: number;
}

export function normalizeStyle(rawStyle?: string | null): IconStyle | null;
export function normalizeFormat(rawFormat?: string | null): ComponentFormat | null;
export function buildComponentFilename(slug: string, format?: ComponentFormat | string): string;

export const MCP_TOOL_DEFINITIONS: ReadonlyArray<McpToolDefinition>;
export const OPENAI_TOOL_SCHEMAS: ReadonlyArray<OpenAiToolSchema>;

export function executeTool(
  name: 'list_categories',
  rawArgs?: Record<string, unknown>
): ToolResult<ListCategoriesData>;
export function executeTool(
  name: 'search_icons',
  rawArgs?: SearchIconsArgs
): ToolResult<SearchIconsResult>;
export function executeTool(
  name: 'get_icon_svg',
  rawArgs: GetIconSvgArgs
): ToolResult<GetIconSvgData>;
export function executeTool(
  name: 'get_icon_component',
  rawArgs: GetIconComponentArgs
): ToolResult<GetIconComponentData>;
export function executeTool(
  name: 'batch_get_icons',
  rawArgs: BatchGetIconsArgs
): ToolResult<BatchGetIconsData>;
export function executeTool(
  name: 'compose_logo',
  rawArgs: ComposeLogoArgs
): ToolResult<ComposeLogoData>;
export function executeTool(
  name: 'pro_status',
  rawArgs?: Record<string, unknown>
): ToolFailure;
export function executeTool(
  name: string,
  rawArgs?: Record<string, unknown>
): ToolResult<unknown>;

export function executeToolAsync(
  name: 'list_categories',
  rawArgs?: Record<string, unknown>
): Promise<ToolResult<ListCategoriesData>>;
export function executeToolAsync(
  name: 'search_icons',
  rawArgs?: SearchIconsArgs
): Promise<ToolResult<SearchIconsResult | ProSearchToolData>>;
export function executeToolAsync(
  name: 'get_icon_svg',
  rawArgs: GetIconSvgArgs
): Promise<ToolResult<GetIconSvgData>>;
export function executeToolAsync(
  name: 'get_icon_component',
  rawArgs: GetIconComponentArgs
): Promise<ToolResult<GetIconComponentData>>;
export function executeToolAsync(
  name: 'batch_get_icons',
  rawArgs: BatchGetIconsArgs
): Promise<ToolResult<BatchGetIconsData>>;
export function executeToolAsync(
  name: 'compose_logo',
  rawArgs: ComposeLogoArgs
): Promise<ToolResult<ComposeLogoData>>;
export function executeToolAsync(
  name: 'pro_status',
  rawArgs?: Record<string, unknown>
): Promise<ToolResult<ProStatusData>>;
export function executeToolAsync(
  name: string,
  rawArgs?: Record<string, unknown>
): Promise<ToolResult<unknown>>;
