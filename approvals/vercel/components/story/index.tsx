import { RULES } from '@/desk/rules';
import { formatEuros } from '@/mcp/money';

import { RefundStory } from './refund-story';

/** The start of the page. To start without it, delete this folder and its two lines in `app/page.tsx`. */
export const Story = () => <RefundStory limit={formatEuros(RULES.aloneCents)} />;
