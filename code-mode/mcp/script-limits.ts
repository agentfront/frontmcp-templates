import type { CodeCallPluginOptionsInput } from '@frontmcp/plugin-codecall';

/** What a script may do. Anyone can send one, so it gets little time, few calls, and no way out of its sandbox. */
export const scriptLimits: CodeCallPluginOptionsInput = {
  mode: 'codecall_only',
  // Scripts only read. A tool that does something is out of their reach until you change this line
  includeTools: (tool) => tool.annotations?.readOnlyHint === true,
  vm: {
    // Reads a script step by step and never hands it to Node.js. The default runtime does not work on Vercel
    runtime: 'interpreter',
    timeoutMs: 2_000,
    maxToolCalls: 60,
    maxInterpreterSteps: 200_000,
  },
  trace: { level: 'calls', maxLines: 60 },
  // Both keep something for a signed-in caller, and this server has none
  runs: { enabled: false },
  keep: { enabled: false },
};
