import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

/**
 * Creates a per-request Supabase client for Server Components, Server Actions,
 * and Route Handlers using Next.js async `cookies()`.
 */
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Ignored when called from a Server Component where setting cookies
            // is disallowed; `src/proxy.ts` handles refreshing session cookies.
          }
        },
      },
    }
  );
}
