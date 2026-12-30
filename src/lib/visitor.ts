/** Vercel sets this header itself, so visitors can't fake it there. */
export const visitor = (request: Request) =>
  request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
