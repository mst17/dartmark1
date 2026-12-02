export const PAGE_SIZES = [12, 24, 48, 96] as const;
export type PageSize = (typeof PAGE_SIZES)[number];

type Query = Pick<URLSearchParams, "getAll">;

export function getPagination(query: Query, total: number) {
  const sizes = query.getAll("pageSize");
  const pageSize: PageSize = sizes.length === 1 && PAGE_SIZES.some(size => String(size) === sizes[0])
    ? Number(sizes[0]) as PageSize : 12;
  const pages = query.getAll("page");
  const value = pages.length === 1 && /^[1-9]\d*$/.test(pages[0]) ? Number(pages[0]) : 1;
  const requested = Number.isSafeInteger(value) ? value : 1;
  const pageCount = Math.ceil(total / pageSize);
  const page = Math.min(requested, Math.max(1, pageCount));
  const offset = (page - 1) * pageSize;
  return {
    page, pageSize, pageCount, offset,
    start: total ? offset + 1 : 0,
    end: Math.min(offset + pageSize, total),
  };
}

export function paginationQuery(page: number, pageSize: PageSize) {
  return `?page=${page}&pageSize=${pageSize}`;
}

export function pageNumbers(page: number, pageCount: number): (number | "ellipsis")[] {
  const visible = new Set([1, pageCount, page - 1, page, page + 1]);
  if (page <= 3) { visible.add(2); visible.add(3); }
  if (page >= pageCount - 2) { visible.add(pageCount - 1); visible.add(pageCount - 2); }
  const sorted = [...visible].filter(number => number >= 1 && number <= pageCount).sort((a, b) => a - b);
  const result: (number | "ellipsis")[] = [];
  for (const [index, number] of sorted.entries()) {
    const previous = sorted[index - 1];
    if (previous && number - previous === 2) result.push(previous + 1);
    else if (previous && number - previous > 2) result.push("ellipsis");
    result.push(number);
  }
  return result;
}
