/** The text of the files that the page shows. A Worker has no files to read, so the build puts them in. */
const texts = import.meta.glob<string>(['/mcp/**/*.{ts,tsx}', '/theater/box-office.ts', '/guide/*'], { query: '?raw', import: 'default', eager: true });

export const readProjectFile = (path: string) => texts[`/${path}`]!.trim();
