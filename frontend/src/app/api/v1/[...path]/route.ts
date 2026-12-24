import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { sessionCookie } from "@/lib/session";

// The browser only calls this website. Each call is passed on to the Express API with the user's token,
// which stays in an httpOnly cookie.
const apiUrl = process.env.API_URL ?? "http://localhost:5000";

type ApiBody = {
  statusCode: number;
  success: boolean;
  message: string;
  data?: Record<string, unknown> | null;
  error?: { code: string };
};

const signedOut: ApiBody = {
  statusCode: 200,
  success: true,
  message: "Nobody is signed in.",
  data: { user: null },
};

const unavailable: ApiBody = {
  statusCode: 502,
  success: false,
  message: "The booking service is not answering. Try again in a minute.",
  error: { code: "API_UNAVAILABLE" },
};

function reply(body: ApiBody): Response {
  return Response.json(body, { status: body.statusCode, headers: { "Cache-Control": "no-store" } });
}

async function callApi(request: NextRequest, token: string | undefined): Promise<ApiBody> {
  const headers = new Headers();
  // The API limits sign-in attempts per visitor, so it needs the visitor's own address.
  for (const name of ["Content-Type", "X-Forwarded-For"]) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const { pathname, search } = request.nextUrl;
  const response = await fetch(new URL(pathname + search, apiUrl), {
    method: request.method,
    headers,
    body: request.method === "GET" ? undefined : (await request.text()) || undefined,
    cache: "no-store",
    // A sleeping free server needs up to a minute to start.
    signal: AbortSignal.timeout(60_000),
  });
  return response.json();
}

async function handle(request: NextRequest): Promise<Response> {
  const cookieStore = await cookies();
  const token = cookieStore.get(sessionCookie)?.value;
  const { pathname } = request.nextUrl;
  const asksWhoIsSignedIn = pathname === "/api/v1/auth/me";
  if (asksWhoIsSignedIn && !token) return reply(signedOut);
  // Signing out works on this device even when the API does not answer.
  const isSigningOut = pathname === "/api/v1/auth/sign-out";
  if (isSigningOut) cookieStore.delete(sessionCookie);

  let body: ApiBody;
  try {
    body = await callApi(request, token);
  } catch {
    return reply(isSigningOut ? signedOut : unavailable);
  }

  if (body.error?.code === "AUTHENTICATION_REQUIRED") {
    cookieStore.delete(sessionCookie);
    if (asksWhoIsSignedIn) return reply(signedOut);
  }

  // Signing in returns the token. It goes into the cookie and never reaches the page.
  if (typeof body.data?.accessToken === "string") {
    cookieStore.set(sessionCookie, body.data.accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: Number(body.data.expiresIn),
    });
    return reply({ ...body, data: { user: body.data.user } });
  }
  return reply(body);
}

export { handle as DELETE, handle as GET, handle as PATCH, handle as POST };
