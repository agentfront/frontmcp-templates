import type { AppBridge, McpUiHostContext } from '@modelcontextprotocol/ext-apps/app-bridge';

import { connectFromBrowser } from './browser-client';
import type { ToolCall } from './tool-info';

const pages = new Map<string, Promise<string>>();

/** The page of a widget. The server sends it once, and the answer of each call brings what to show in it. */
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

/** Runs a widget in a frame, as an AI app does. The official MCP Apps package checks every message it sends. This one may call no tools. */
export async function hostWidget(frame: HTMLIFrameElement, call: ToolCall, context: McpUiHostContext, onSize: (height: number) => void): Promise<AppBridge> {
  const { resourceUri } = (call.toolMetadata as { app: { resourceUri: string } }).app;
  const [{ AppBridge, PostMessageTransport }, page] = await Promise.all([import('@modelcontextprotocol/ext-apps/app-bridge'), loadWidgetPage(resourceUri)]);
  const bridge = new AppBridge(null, { name: 'frontmcp-skills-page', version: '1.0.0' }, {}, { hostContext: context });

  bridge.onerror = (error) => console.error(error);
  bridge.oninitialized = () => {
    void bridge.sendToolInput({ arguments: call.input as Record<string, unknown> });
    void bridge.sendToolResult(call.output as Parameters<AppBridge['sendToolResult']>[0]);
  };
  bridge.onsizechange = ({ height }) => height && onSize(height);

  const view = frame.contentWindow!;
  await bridge.connect(new PostMessageTransport(view, view));
  frame.srcdoc = page;
  return bridge;
}
