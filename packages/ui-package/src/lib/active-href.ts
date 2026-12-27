const contains = (href: string, path: string) => path === href || path.startsWith(href === "/" ? "/" : `${href}/`);

/** The menu link of the open page. The most exact match wins, so /partners/verify doesn't also mark /partners. */
export const findActiveHref = (hrefs: string[], path: string): string | undefined =>
  hrefs.filter((href) => contains(href, path)).sort((a, b) => b.length - a.length)[0];
