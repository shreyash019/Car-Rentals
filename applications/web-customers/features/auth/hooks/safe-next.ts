const HERE = "http://app.invalid";

/** The page to open after login. Links to other sites are ignored, so nobody can be sent away by a crafted link. */
export function safeNext(next: string | null): string {
  if (!next?.startsWith("/")) return "/";
  try {
    const url = new URL(next, HERE);
    return url.origin === HERE ? `${url.pathname}${url.search}` : "/";
  } catch {
    return "/";
  }
}

/** Adds the page to return to, if there is one. */
export function withNext(path: string, next: string): string {
  if (next === "/") return path;
  return `${path}${path.includes("?") ? "&" : "?"}next=${encodeURIComponent(next)}`;
}
