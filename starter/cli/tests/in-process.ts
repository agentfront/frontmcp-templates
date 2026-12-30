import { FrontMcpInstance } from '@frontmcp/sdk';

import { server } from '@/mcp/server';

import { connect } from './client';

const handler = FrontMcpInstance.createFetchHandler(server);

export const handleMcpRequest = async (request: Request): Promise<Response> => (await handler)(request);

/** Connects to the server in this process, with no network request. */
export const connectInProcess = () => connect('http://localhost/mcp', (input, init) => handleMcpRequest(new Request(input, init)));
