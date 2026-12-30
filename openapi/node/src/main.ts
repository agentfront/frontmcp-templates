import { FrontMcp } from '@frontmcp/sdk';

import { server } from '../mcp/server';

@FrontMcp(server)
export default class Server {}
