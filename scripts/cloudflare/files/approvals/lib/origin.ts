/** The address a visitor sees. A Worker gets it from Cloudflare, so no header has to say it, and none is believed. */
export const originOf = (request: Request): string => new URL(request.url).origin;
