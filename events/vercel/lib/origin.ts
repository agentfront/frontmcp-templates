/** The address a visitor sees. Behind a proxy, `request.url` has the one of the server inside. */
export function originOf(request: Request): string {
  const inside = new URL(request.url);
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host') ?? inside.host;
  const protocol = request.headers.get('x-forwarded-proto')?.split(',')[0] ?? inside.protocol.slice(0, -1);
  return `${protocol}://${host}`;
}
