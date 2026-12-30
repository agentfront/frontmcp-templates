import type { ToolInfo } from '@/lib/tool-info';

import { NightStory } from './night-story';

/** The start of the page. To start without it, delete this folder and its two lines in `app/page.tsx`. */
export const Story = ({ pictureTool }: { pictureTool: ToolInfo }) => <NightStory pictureTool={pictureTool} />;
