import type { TemplateContext, ToolUIConfig } from '@frontmcp/sdk';

import { drawBaked } from '../art/baked';
import type { Baked } from '../bakery/kitchen';

interface Answer {
  summary: string;
  baked: Baked;
}

const STYLES = `
:root { color-scheme: light dark; }
[data-theme='light'] { color-scheme: light; }
[data-theme='dark'] { color-scheme: dark; }
body { margin: 0; background: light-dark(#fff, #23272f); color: light-dark(#23272f, #f6f7f9); font: 16px/1.45 system-ui, sans-serif; }
main { max-width: 460px; margin: 0 auto; padding: 12px 16px 16px; text-align: center; }
.plate { padding: 14px 10px 4px; border-radius: 16px; background: light-dark(#fbf3e6, #3a3230); }
svg { display: block; width: 100%; }
p { margin: 12px 0 0; }`;

/** The bread as a small page in the chat. The drawing is made of numbers from the kitchen, and no text from outside gets into it. */
export const breadPage: ToolUIConfig<unknown, Answer> = {
  template: ({ output, helpers: { html, trustedHtml } }: TemplateContext<unknown, Partial<Answer> | undefined>) => {
    // FrontMCP also calls this when the kitchen refused a dough, and then sends the page to nobody
    if (!output?.baked) return '';
    return html`<style>${trustedHtml(STYLES)}</style><main><div class="plate">${trustedHtml(drawBaked(output.baked, 'bread'))}</div><p>${output.summary}</p></main>`;
  },
};
