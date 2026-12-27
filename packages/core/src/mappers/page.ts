export type PageView<T> = { items: T[]; total: number; page: number; pageCount: number; pageSize: number };

/** One page of a list. A page that is too high becomes the last one. */
export function toPage<T>(all: T[], page: number, pageSize: number): PageView<T> {
  const pageCount = Math.max(1, Math.ceil(all.length / pageSize));
  const current = Math.min(page, pageCount);
  return { items: all.slice((current - 1) * pageSize, current * pageSize), total: all.length, page: current, pageCount, pageSize };
}
