const { API_URL, VERCEL_PROJECT_PRODUCTION_URL, PORT = '3000' } = process.env;

const thisApp = VERCEL_PROJECT_PRODUCTION_URL ? `https://${VERCEL_PROJECT_PRODUCTION_URL}` : `http://localhost:${PORT}`;

/** Where your API is. Until you set API_URL, it is the sample API of this app. */
export const apiUrl = API_URL || `${thisApp}/api/hotel`;
