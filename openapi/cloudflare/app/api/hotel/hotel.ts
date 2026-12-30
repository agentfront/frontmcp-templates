import { bookings, guests, rooms } from './data';

/** The sample API that `openapi.json` describes. Delete `app/api/hotel` once the server calls your own API. */
export async function answerHotelRequest(request: Request): Promise<Response> {
  const { pathname, searchParams } = new URL(request.url);
  const [resource, id] = pathname.replace(/^\/api\/hotel\//, '').split('/');
  const operation = [request.method, resource, id && 'one'].filter(Boolean).join(' ');

  if (operation === 'GET rooms one' && id === 'free') {
    const night = searchParams.get('night') ?? '';
    const sleepers = Number(searchParams.get('guests') ?? 1);
    const free = rooms.filter((room) => room.freeOn.includes(night) && room.sleeps >= sleepers);
    return Response.json({ night, rooms: free.map(describeRoom) });
  }
  if (operation === 'GET rooms one') return found(rooms.map(describeRoom).find((room) => room.id === id));
  if (operation === 'GET bookings one') return found(bookings.find((booking) => booking.id === id));

  if (!process.env.API_KEY || request.headers.get('x-api-key') !== process.env.API_KEY) {
    return Response.json({ error: 'This needs a key' }, { status: 401 });
  }
  if (operation === 'GET guests') return Response.json(guests);
  if (operation === 'DELETE bookings one') return found(bookings.find((booking) => booking.id === id));
  if (operation === 'POST bookings') {
    const { roomId, night, guest } = (await request.json()) as Record<string, string>;
    const room = rooms.find((candidate) => candidate.id === roomId);
    return room ? Response.json({ id: 'B-206', guest, room: room.name, night }, { status: 201 }) : found(undefined);
  }
  return found(undefined);
}

const describeRoom = ({ id, name, price, sleeps, has }: (typeof rooms)[number]) => ({ id, name, price, sleeps, has });

const found = (value: unknown) => (value ? Response.json(value) : Response.json({ error: 'Not found' }, { status: 404 }));
