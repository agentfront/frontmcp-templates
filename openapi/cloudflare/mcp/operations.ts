import type { ToolTransform } from '@frontmcp/adapter-openapi';

import { freeRoomsWidget } from './widgets/free-rooms';

/** The operations the model may use. The rest are not tools. */
export const operations: Record<string, ToolTransform> = {
  findFreeRooms: { name: 'find_free_rooms', ui: freeRoomsWidget },
  getRoom: { name: 'get_room' },
  getBooking: { name: 'get_booking' },
};
