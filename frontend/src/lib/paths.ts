// Reads the page to open after signing in. Only pages on this website are allowed.
export function getSafePath(next: string | null): string {
  const base = "http://site.invalid";
  if (!next || !URL.canParse(next, base)) return "/dashboard";
  const url = new URL(next, base);
  return url.origin === base ? url.pathname + url.search : "/dashboard";
}

export function getSignInPath(next: string): string {
  return `/sign-in?next=${encodeURIComponent(next)}`;
}
