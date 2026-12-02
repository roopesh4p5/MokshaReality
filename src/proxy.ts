import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

/**
 * Next.js 16 Proxy entry point (replaces deprecated `middleware.ts`) to keep
 * Supabase SSR auth sessions refreshed across requests.
 */
export async function proxy(request: NextRequest) {
  return await updateSession(request);
}

export const config = {
  matcher: [
    /*
     * Match all request paths except static files, Next.js internals,
     * public images, static HTML verification files, and the MapLibre worker script.
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|mjs|html)$).*)",
  ],
};
