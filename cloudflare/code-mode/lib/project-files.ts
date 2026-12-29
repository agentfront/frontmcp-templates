/** The text of the server's files and the guide's. A Worker has no files to read, so the build puts them in. */
const texts = import.meta.glob<string>(['/mcp/**/*.ts', '/guide/*.ts'], { query: '?raw', import: 'default', eager: true });

/** A file in `mcp/`, for the page to show. */
export const readServerFile = (file: string) => texts[`/mcp/${file}`]!.trim();

/** A file in `guide/`, for the page to show. */
export const readGuideFile = (file: string) => texts[`/guide/${file}`]!.trim();
