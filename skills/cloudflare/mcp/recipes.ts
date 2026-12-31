import { registerBundledFiles, skillDir } from '@frontmcp/sdk';

/** A Worker has no files to read, so the build puts the folder `skills/` in. */
const files = Object.entries(import.meta.glob<string>('/skills/*/**/*', { query: '?raw', import: 'default', eager: true }));

const ROOT = '/app';
const skillFiles = Object.fromEntries(files.map(([path, text]) => [`${ROOT}${path}`, { text, modifiedAt: 0 }]));
registerBundledFiles({ root: ROOT, widgets: {}, skillFiles, skillLinks: {} });

const names = [...new Set(files.map(([path]) => path.split('/')[2]!))].sort();

/** Every folder in `skills/` is one skill. Add a folder, and the server has it. */
export const recipes = await Promise.all(names.map((name) => skillDir(`${ROOT}/skills/${name}`)));

/** All pages, read once. A page that is not in this list does not exist, so no path can lead out of the folder. */
export const pages = new Map(files.filter(([path]) => path.endsWith('.md')).map(([path, text]) => [path.slice('/skills/'.length), text]));
