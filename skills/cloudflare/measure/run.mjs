import { createViteServer } from 'vitest/node';

process.env.FRONTMCP_LOG_LEVEL ??= 'error';

const vite = await createViteServer({ configFile: './vitest.config.ts', server: { middlewareMode: true, ws: false, watch: null }, appType: 'custom', logLevel: 'error' });
try {
  const { measure } = await vite.ssrLoadModule('/measure/index.ts');
  await measure(process.argv.slice(2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
await vite.close();
