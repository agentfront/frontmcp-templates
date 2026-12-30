/** What is different in the command line version: the server of the Node version, built as a program. See scripts/platforms.mjs. */
import { MCP_CLIENT, sortByName } from '../cloudflare/changes.mjs';
import * as node from '../node/changes.mjs';

export const TEMPLATES = ['starter'];
export const LEFTOVERS = node.LEFTOVERS;

export const foldersOf = () => [node.SERVER_FILES, 'scripts/cli/files'];
export const choiceOf = node.choiceOf;

const SERVER_EDITS = ['mcp/server.ts', 'mcp/widgets/order-tracker.ts', 'tests/server.spec.ts'];

export const editsOf = (template) => [
  ...node.editsOf(template).filter(([file]) => SERVER_EDITS.includes(file)),
  [
    'README.md',
    [
      ['It is now on the page and in every connected AI app.', 'Build the program again, and it has the command `cancel-order`.'],
      ['The page teaches a second tool too, one that draws its answer. Both are in `guide/`, and a test runs them.\n\n', ''],
    ],
  ],
  [
    'AGENTS.md',
    [
      ...node.editsOf(template).find(([file]) => file === 'AGENTS.md')[1],
      ['for Node.js. The server is in `mcp/`, and `src/main.ts` starts it.', 'that is also a command line program. The tools are in `mcp/`, and the build starts at `src/main.ts`.'],
      ["The build writes CommonJS, and the server doesn't start with it.", 'The build fails with it.\n- Keep `@modelcontextprotocol/client` in `dependencies`. The program loads it when it runs.'],
    ],
  ],
];

export function packageOf(_template, manifest) {
  const { name, version, license, engines } = manifest;
  const { dependencies, devDependencies } = node.serverPackages(manifest);
  return {
    name,
    version,
    private: true,
    license,
    engines,
    bin: { [name]: `dist/cli/${name}-cli.bundle.js` },
    files: ['dist/cli'],
    scripts: { build: 'frontmcp build --target cli --js', ...node.TEST_SCRIPTS },
    dependencies: sortByName({ ...dependencies, ...MCP_CLIENT }),
    devDependencies,
  };
}
