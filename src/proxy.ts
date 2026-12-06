import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { Database } from "@/lib/supabase/database.types";
import { getSupabaseConfig } from "@/lib/supabase/env";

// Runs for /admin only. Keeps the Supabase session fresh and sends signed-out
// visitors to the login page. This is an optimistic check: every admin page
// and Server Action still verifies admin access itself (src/lib/admin/auth.ts).
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const authHeaders: Record<string, string> = {};

  const { url, key } = getSupabaseConfig();
  const supabase = createServerClient<Database>(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
        // Responses that set auth cookies must never be cached by a CDN.
        Object.assign(authHeaders, headers);
        for (const [header, value] of Object.entries(authHeaders)) {
          response.headers.set(header, value);
        }
      },
    },
  });

  // Validates the JWT and refreshes it when it is about to expire. Must run
  // before the response is produced so refreshed cookies reach the browser.
  const { data } = await supabase.auth.getClaims();
  const isSignedIn = Boolean(data?.claims?.sub);

  const { pathname } = request.nextUrl;
  if (!isSignedIn && pathname !== "/admin/login") {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/admin/login";
    loginUrl.search = "";
    if (pathname !== "/admin") {
      loginUrl.searchParams.set("next", pathname);
    }

    const redirect = NextResponse.redirect(loginUrl);
    for (const cookie of response.cookies.getAll()) {
      redirect.cookies.set(cookie);
    }
    for (const [header, value] of Object.entries(authHeaders)) {
      redirect.headers.set(header, value);
    }
    return redirect;
  }

  return response;
}

export const config = {
  matcher: ["/admin/:path*"],
};
