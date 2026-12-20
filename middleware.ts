import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { premiumEnabled } from "@/lib/features";

// Refreshes the Supabase auth session on every request so sessions persist
// across page loads. This does NOT gate any routes behind login — every page
// remains accessible to anonymous visitors. The one exception is the premium
// section, which is gated below on a launch flag rather than on who you are.
export async function middleware(request: NextRequest) {
  // The premium section does not exist until it is switched on for this
  // environment. Checked here, before anything else, so the routes are
  // genuinely unreachable rather than merely unlinked - leaving "Premium"
  // out of the nav hides the door, it does not lock it, and /premium would
  // still answer to anyone who typed the URL. The matcher below covers
  // /api/* too, so premium route handlers are gated by this same check.
  if (!premiumEnabled && request.nextUrl.pathname.startsWith("/premium")) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  let refreshedCookies: { name: string; value: string; options: CookieOptions }[] = [];

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          refreshedCookies = cookiesToSet;
        },
      },
    }
  );

  // Refresh the session if expired - required for Server Components.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Pass the already-verified user id to Server Components via a request
  // header, so pages don't need a second network round trip to Supabase's
  // auth server to re-verify the same request. Set on `request` (not just
  // the response we return) so it overwrites anything a client tried to
  // send under this header name — it can't be spoofed by the caller.
  request.headers.set("x-user-id", user?.id ?? "");

  const response = NextResponse.next({ request });
  refreshedCookies.forEach(({ name, value, options }) => response.cookies.set(name, value, options));

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
