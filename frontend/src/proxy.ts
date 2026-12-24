import { NextResponse, type NextRequest } from "next/server";
import { getSignInPath } from "@/lib/paths";
import { sessionCookie } from "@/lib/session";

// Sends signed-out visitors to sign in, then back to the page they wanted.
// The API still checks the token and the role on every request.
export function proxy(request: NextRequest) {
  if (request.cookies.has(sessionCookie)) return NextResponse.next();
  const { pathname, search } = request.nextUrl;
  return NextResponse.redirect(new URL(getSignInPath(pathname + search), request.url));
}

// Next.js loads a linked page before the click and remembers the answer. A remembered redirect would lead back to
// sign-in even after signing in, so these requests pass. The pages hold no customer data until the API sends it.
export const config = {
  matcher: [{ source: "/dashboard/:path*", missing: [{ type: "header", key: "next-router-prefetch" }] }],
};
