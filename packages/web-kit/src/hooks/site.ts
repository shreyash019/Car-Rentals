/**
 * Opens a page of any app, with an address of the whole site. This is a real page load, because the router of one app
 * doesn't know the pages of the others. Inside one app, use the router.
 */
export const site = {
  open: (href: string) => window.location.assign(href),
  /** Without a way back to this page. */
  replace: (href: string) => window.location.replace(href),
};
