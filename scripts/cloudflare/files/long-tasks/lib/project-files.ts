/** The text of the files that the page shows. A Worker has no files to read, so the build puts them in. */
const texts = import.meta.glob<string>(['/mcp/tools/*.ts', '/mcp/widgets/picture.widget.tsx', '/workflows/take-picture.ts', '/observatory/pictures.ts', '/guide/**/*.ts'], { query: '?raw', import: 'default', eager: true });

export const readProjectFile = (path: string) => texts[`/${path}`]!.trim();
