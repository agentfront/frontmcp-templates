import { answerHotelRequest } from '@/app/api/hotel/hotel';

const SAMPLE_API = 'http://localhost/api/hotel';

/** Where your API is. Until you set API_URL, it is the sample API of this app. */
export const apiUrl = process.env.API_URL || SAMPLE_API;

if (apiUrl === SAMPLE_API) answerSampleRequestsHere();

/** A Worker can't be sure to reach its own address, so the sample API answers without the network. */
function answerSampleRequestsHere() {
  const fetchFromNetwork = globalThis.fetch;
  globalThis.fetch = async (input, init) => {
    const request = new Request(input, init);
    return request.url.startsWith(`${SAMPLE_API}/`) ? answerHotelRequest(request) : fetchFromNetwork(request);
  };
}
