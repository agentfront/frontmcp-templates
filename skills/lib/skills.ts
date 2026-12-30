import { connectFromBrowser } from './browser-client';

export interface ListedSkill {
  uri: string;
  frontmatter: { name: string; description: string };
  resources: { uri: string; digest: string; size: number }[];
}

/** `skills/list` belongs to an extension of MCP that the client of this page does not know, so the page sends the request itself. */
export async function listSkills(): Promise<ListedSkill[]> {
  const response = await fetch('/mcp', {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'skills/list', params: {} }),
  });
  const text = await response.text();
  const line = text.split('\n').find((part) => part.startsWith('data: '));
  const { result } = JSON.parse(line?.slice(6) ?? text) as { result?: { skills: ListedSkill[] } };
  if (!result) throw new Error('The server did not list its skills.');
  return result.skills;
}

/** Reads a page of a skill at its `skill://` address. */
export async function readSkill(uri: string): Promise<string> {
  const client = await connectFromBrowser();
  const { contents } = await client.readResource({ uri });
  return (contents[0] as { text: string }).text;
}

/** The digest of a text, as `skills/list` writes it. */
export async function digestOf(text: string): Promise<string> {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return `sha256:${[...new Uint8Array(hash)].map((byte) => byte.toString(16).padStart(2, '0')).join('')}`;
}
