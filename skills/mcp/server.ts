import 'reflect-metadata';

import { App, FrontMcpInstance, type WebFetchHandler } from '@frontmcp/sdk';

import { recipes } from './recipes';
import { BakeTool } from './tools/bake';
import { FoldDoughTool } from './tools/fold-dough';
import { MixDoughTool } from './tools/mix-dough';
import { OpenRecipeTool } from './tools/open-recipe';
import { RestDoughTool } from './tools/rest-dough';

@App({
  id: 'bakery',
  name: 'Bakery',
  tools: [OpenRecipeTool, MixDoughTool, FoldDoughTool, RestDoughTool, BakeTool],
  skills: recipes,
})
class BakeryApp {}

export const build = (): Promise<WebFetchHandler> =>
  FrontMcpInstance.createFetchHandler({
    info: { name: 'frontmcp-skills', version: '1.0.0' },
    apps: [BakeryApp],
    // Open to anyone, and so are the recipes. Add sign-in for your own: https://frontmcp.dev/learn/authenticating-clients
    auth: { mode: 'public' },
    // A wrong or made-up argument is refused, not ignored
    input: { undeclaredKeys: 'fail' },
    http: { entryPath: '/mcp' },
    // The same on your computer as on Vercel: every request stands on its own
    transport: { protocol: 'stateless-api' },
    storage: { memory: 'acknowledged' },
  });
