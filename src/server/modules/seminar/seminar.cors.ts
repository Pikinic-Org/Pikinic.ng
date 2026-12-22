// The seminar form is on its own domain, so browsers need permission to call
// this API from there. Nothing else may.
const SEMINAR_ORIGIN = "https://webinar.pikinic.ng";
const LOCAL_ORIGIN = /^http:\/\/localhost(:\d+)?$/;

export function isAllowedOrigin(origin: string) {
  return origin === SEMINAR_ORIGIN || (process.env.NODE_ENV === "development" && LOCAL_ORIGIN.test(origin));
}

/** Adds the CORS headers, for an allowed origin only. */
export function withCors<T extends Response>(request: Request, response: T): T {
  response.headers.append("Vary", "Origin");
  const origin = request.headers.get("origin");
  if (origin && isAllowedOrigin(origin)) {
    response.headers.set("Access-Control-Allow-Origin", origin);
    response.headers.set("Access-Control-Allow-Methods", "POST, OPTIONS");
    response.headers.set("Access-Control-Allow-Headers", "Content-Type");
    response.headers.set("Access-Control-Max-Age", "86400");
  }
  return response;
}
