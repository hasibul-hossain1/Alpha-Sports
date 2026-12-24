// Reads the page to open after signing in. Only pages on this website are allowed.
export function getSafePath(next: string | null): string {
  const base = "http://site.invalid";
  if (!next || !URL.canParse(next, base)) return "/dashboard";
  const url = new URL(next, base);
  // Browsers read a path that starts with two slashes as the address of another website.
  const isHere = url.origin === base && !url.pathname.startsWith("//");
  return isHere ? url.pathname + url.search : "/dashboard";
}

export function getSignInPath(next: string): string {
  return `/sign-in?next=${encodeURIComponent(next)}`;
}
