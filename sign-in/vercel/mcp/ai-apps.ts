import { siteAddress } from '@/house/site-address';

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
  // Apps on the person's own computer, such as Claude Code
  'http://localhost:*/*',
  'http://127.0.0.1:*/*',
];

/** The page is an AI app too. It is one fixed client, because registrations are limited. */
export const pageApp = () => ({ clientId: 'this-page', redirectUri: `${siteAddress()}/api/page/signed-in` });

/** The apps that may ask for a key. */
export function allowedApps() {
  const { clientId, redirectUri } = pageApp();
  return {
    enabled: true,
    allowedRedirectUris: [...RETURN_ADDRESSES, redirectUri],
    clients: [{ clientId, clientName: 'This page', redirectUris: [redirectUri], grantTypes: ['authorization_code' as const] }],
  };
}
