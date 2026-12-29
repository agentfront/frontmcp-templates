/** Where AI apps go back to after a sign-in. An app that registers itself may use only these. */
export const RETURN_ADDRESSES = [
  // ChatGPT
  'https://chatgpt.com/connector_platform_oauth_redirect',
  'https://chatgpt.com/connector/oauth/*',
  // Claude
  'https://claude.ai/api/mcp/auth_callback',
  // VS Code
  'https://vscode.dev/redirect',
  // Grok Build (Cursor)
  'https://www.cursor.com/agents/mcp/oauth/callback',
  // Vercel Connect
  'https://connect.vercel.com/callback',
  // Apps on the person's own computer, such as Claude Code
  'http://localhost:*/*',
  'http://127.0.0.1:*/*',
];

/** The page's own chat is an AI app too. It is one fixed client, because registrations are limited. Nobody can own its address. */
export const PAGE_APP = { clientId: 'this-page', clientName: 'This page', redirectUri: 'https://this-page.invalid/signed-in' };
