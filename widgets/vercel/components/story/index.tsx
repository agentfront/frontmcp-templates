import type { ToolInfo } from '@/lib/tool-info';

import { TheaterStory } from './theater-story';

/** The start of the page. To start without it, delete this folder and its two lines in `app/page.tsx`. */
export const Story = ({ seatTool }: { seatTool: ToolInfo }) => <TheaterStory seatTool={seatTool} />;
