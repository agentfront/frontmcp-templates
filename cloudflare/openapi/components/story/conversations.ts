/** What the person in the drawing asks for each operation, and how an AI would put the API's answer. */
interface Conversation {
  /** What stands on the crate, under the method. */
  crate: string;
  question: string;
  /** The tool call behind the answer. The page makes it only if this server has the tool. */
  input?: Record<string, unknown>;
  /** The reply, and the rooms whose light goes on. */
  tell?: (data: never) => { reply: string; lit: string[] };
}

interface Room {
  id: string;
  name: string;
  price: number;
  has: string[];
}

const listNames = (names: string[]) => (names.length > 1 ? `${names.slice(0, -1).join(', ')} or ${names.at(-1)}` : names[0]);

export const conversations: Record<string, Conversation> = {
  findFreeRooms: {
    crate: 'free rooms',
    question: 'Any room on Friday?',
    input: { night: 'Friday' },
    tell: ({ rooms }: { rooms: Room[] }) => ({
      reply: rooms.length ? `Yes: ${listNames(rooms.map(({ name }) => name))}, from €${rooms[0]!.price}.` : 'No, every room is taken.',
      lit: rooms.map(({ id }) => id),
    }),
  },
  getRoom: {
    crate: 'room',
    question: 'What is in the attic?',
    input: { roomId: 'attic' },
    tell: ({ id, price, has }: Room) => ({ reply: `A ${has.join(' and a ')}. €${price} a night.`, lit: [id] }),
  },
  getBooking: {
    crate: 'booking',
    question: 'Who has booking B-204?',
    input: { bookingId: 'B-204' },
    tell: ({ guest, room, night }: Record<'guest' | 'room' | 'night', string>) => ({
      reply: `${guest}, in the ${room} room on ${night}.`,
      lit: [room.toLowerCase()],
    }),
  },
  createBooking: { crate: 'booking', question: 'Book the attic for Friday' },
  cancelBooking: { crate: 'booking', question: 'Cancel booking B-204' },
  listGuests: { crate: 'guests', question: 'Who stayed here?' },
};
