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

export const config = { matcher: "/dashboard/:path*" };
