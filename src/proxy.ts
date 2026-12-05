import { NextResponse, type NextRequest } from "next/server";
// Not the cached wrapper: "use cache" is not available in Proxy. It is one indexed lookup by unique slug.
import { catalogDetailExists } from "@/lib/catalog";

// With cacheComponents, notFound() inside a streamed page can't change the HTTP status
// (the shell is already sent with 200). Check detail slugs here so unknown movies/genres
// get a real 404 for crawlers and clients.
export async function proxy(req: NextRequest) {
  // Only page loads/prefetches. Server Action POSTs (e.g. logout from a movie that was just
  // hidden) must reach their handler instead of being turned into a 404.
  if (req.method !== "GET" && req.method !== "HEAD") return NextResponse.next();
  if (!(await catalogDetailExists(req.nextUrl.pathname))) {
    return NextResponse.rewrite(new URL("/__not-found", req.url), { status: 404 });
  }
  return NextResponse.next();
}

export const config = { matcher: ["/movies/:slug", "/genres/:slug", "/series/:slug"] };
