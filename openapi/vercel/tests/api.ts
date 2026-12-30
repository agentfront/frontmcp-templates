import { answerHotelRequest } from '@/app/api/hotel/hotel';

/** Lets the adapter reach the sample API without a network. Every request it sends is kept, to check it. */
export function serveSampleApi() {
  const received: Request[] = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (input, init) => {
    const request = new Request(input, init);
    if (!request.url.includes('/api/hotel/')) return realFetch(input, init);
    received.push(request.clone());
    return answerHotelRequest(request);
  };
  return { received, stop: () => void (globalThis.fetch = realFetch) };
}
