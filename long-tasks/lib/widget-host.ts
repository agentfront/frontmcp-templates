import type { AppBridge, McpUiHostContext, McpUiUpdateModelContextRequest } from '@modelcontextprotocol/ext-apps/app-bridge';
import { splitMCPAppTools, type CallToolResult } from '@ai-sdk/mcp';

import { connectFromBrowser } from './browser-client';
import type { ToolCall } from './tool-info';

/** What a widget told the model: the text the model gets, and the data behind it. */
export interface ModelContext {
  text: string;
  data?: Record<string, unknown>;
}

export type DisplayMode = 'inline' | 'fullscreen';

export interface WidgetEvents {
  /** The widget told the model something. */
  onModelContext?: (context: ModelContext) => void;
  /** The widget called a tool, and this is the server's answer. */
  onToolCall?: (name: string, input: Record<string, unknown>, result: CallToolResult) => void;
  onSize: (height: number) => void;
  onDisplayMode: (mode: DisplayMode) => void;
}

const pages = new Map<string, Promise<string>>();

/** The page of a widget. The server sends it once, and every answer of the tool uses it. */
export function loadWidgetPage(uri: string): Promise<string> {
  let page = pages.get(uri);
  if (!page) {
    page = connectFromBrowser()
      .then((client) => client.readResource({ uri }))
      .then(({ contents: [content] }) => (content as { text: string }).text);
    page.catch(() => pages.delete(uri));
    pages.set(uri, page);
  }
  return page;
}

let namesForPages: Promise<string[]> | undefined;

/** Only the tools that the server offers to pages. Whatever else a widget asks for is refused here. */
async function callForWidget(name: string, input: Record<string, unknown>): Promise<CallToolResult> {
  const client = await connectFromBrowser();
  namesForPages ??= client.listTools().then(
    (all) => splitMCPAppTools(all).appVisible.tools.map((tool) => tool.name),
    (error: unknown) => {
      namesForPages = undefined;
      throw error;
    },
  );
  if (!(await namesForPages).includes(name)) throw new Error(`A widget may not call ${name}.`);
  return client.callTool({ name, arguments: input });
}

const readContext = ({ content, structuredContent }: McpUiUpdateModelContextRequest['params']): ModelContext => ({
  text: (content ?? []).flatMap((part) => (part.type === 'text' ? [part.text] : [])).join('\n'),
  data: structuredContent,
});

/** Runs a widget in a frame, as an AI app does. The official MCP Apps package checks every message it sends. */
export async function hostWidget(frame: HTMLIFrameElement, call: ToolCall, context: McpUiHostContext, events: WidgetEvents): Promise<AppBridge> {
  const { resourceUri } = (call.toolMetadata as { app: { resourceUri: string } }).app;
  const [{ AppBridge, PostMessageTransport }, page] = await Promise.all([import('@modelcontextprotocol/ext-apps/app-bridge'), loadWidgetPage(resourceUri)]);
  const bridge = new AppBridge(null, { name: 'frontmcp-long-tasks-page', version: '1.0.0' }, { serverTools: {}, updateModelContext: { text: {}, structuredContent: {} } }, { hostContext: context });

  bridge.onerror = (error) => console.error(error);
  bridge.oninitialized = () => {
    void bridge.sendToolInput({ arguments: call.input as Record<string, unknown> });
    void bridge.sendToolResult(call.output as Parameters<AppBridge['sendToolResult']>[0]);
  };
  bridge.oncalltool = async ({ name, arguments: input = {} }) => {
    const result = await callForWidget(name, input);
    events.onToolCall?.(name, input, result);
    return result as Awaited<ReturnType<NonNullable<AppBridge['oncalltool']>>>;
  };
  bridge.onupdatemodelcontext = async (params) => {
    events.onModelContext?.(readContext(params));
    return {};
  };
  bridge.onsizechange = ({ height }) => height && events.onSize(height);
  bridge.onrequestdisplaymode = async ({ mode }) => {
    const next = mode === 'fullscreen' ? 'fullscreen' : 'inline';
    events.onDisplayMode(next);
    return { mode: next };
  };

  const view = frame.contentWindow!;
  await bridge.connect(new PostMessageTransport(view, view));
  frame.srcdoc = page;
  return bridge;
}
