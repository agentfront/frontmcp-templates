import { answerHotelRequest } from '../hotel';

export const GET = (request: Request) => answerHotelRequest(request);
export const POST = GET;
export const DELETE = GET;
