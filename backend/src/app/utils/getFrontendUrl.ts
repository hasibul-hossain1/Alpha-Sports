export function getFrontendUrl(): URL | null {
  const value = process.env.FRONTEND_URL?.trim();
  return value && URL.canParse(value) ? new URL(value) : null;
}
