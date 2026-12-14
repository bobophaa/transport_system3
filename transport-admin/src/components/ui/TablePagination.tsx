"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { toKhmerDigits } from "@/lib/format";

export interface TablePaginationProps {
  page: number;
  totalPages: number;
  totalItems: number;
  pageSize?: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (pageSize: number) => void;
  pageSizeOptions?: number[];
  itemLabel?: string;
  compact?: boolean;
  khmerNumerals?: boolean;
  totalConnectorLabel?: string;
  perPageLabel?: string;
}

export function paginateItems<T>(
  items: T[],
  page: number,
  pageSize: number
): { pagedItems: T[]; safePage: number; totalPages: number } {
  const safeSize = Math.max(1, pageSize);
  const totalPages = Math.max(1, Math.ceil(items.length / safeSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * safeSize;
  return {
    pagedItems: items.slice(start, start + safeSize),
    safePage,
    totalPages,
  };
}

function getPageTokens(current: number, total: number): Array<number | "ellipsis"> {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const tokens: Array<number | "ellipsis"> = [1];
  const left = Math.max(2, current - 1);
  const right = Math.min(total - 1, current + 1);

  if (left > 2) tokens.push("ellipsis");
  for (let p = left; p <= right; p++) tokens.push(p);
  if (right < total - 1) tokens.push("ellipsis");
  tokens.push(total);
  return tokens;
}

export default function TablePagination({
  page,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [10, 20, 50],
  itemLabel = "លទ្ធផល",
  compact = false,
  khmerNumerals = false,
  totalConnectorLabel = "នៃ",
  perPageLabel,
}: TablePaginationProps) {
  const safeTotalPages = Math.max(1, totalPages);
  const safePage = Math.min(Math.max(1, page), safeTotalPages);
  const tokens = getPageTokens(safePage, safeTotalPages);

  const fmt = (val: number | string) =>
    khmerNumerals ? toKhmerDigits(val) : String(val);

  const rangeStart =
    pageSize && totalItems > 0 ? (safePage - 1) * pageSize + 1 : 0;
  const rangeEnd =
    pageSize && totalItems > 0 ? Math.min(totalItems, safePage * pageSize) : 0;

  return (
    <div className="flex w-full flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-3 text-xs text-muted">
        <p className="tabular-nums">
          {totalItems === 0 ? (
            <>
              សរុប {fmt(0)} {itemLabel}
            </>
          ) : pageSize && !compact ? (
            <>
              បង្ហាញ{" "}
              <span className="font-semibold text-ink">
                {fmt(rangeStart)}–{fmt(rangeEnd)}
              </span>{" "}
              {totalConnectorLabel}{" "}
              <span className="font-semibold text-ink">
                {khmerNumerals
                  ? toKhmerDigits(totalItems)
                  : totalItems.toLocaleString("en-US")}
              </span>
              {itemLabel ? ` ${itemLabel}` : ""}
            </>
          ) : (
            <>
              ទំព័រ{" "}
              <span className="font-semibold text-ink">{fmt(safePage)}</span>{" "}
              នៃ{" "}
              <span className="font-semibold text-ink">
                {fmt(safeTotalPages)}
              </span>{" "}
              · សរុប{" "}
              <span className="font-semibold text-ink">
                {khmerNumerals
                  ? toKhmerDigits(totalItems)
                  : totalItems.toLocaleString("en-US")}
              </span>
              {itemLabel ? ` ${itemLabel}` : ""}
            </>
          )}
        </p>

        {onPageSizeChange && pageSize && !compact && (
          <label className="inline-flex items-center gap-1.5">
            <span className="text-[11px] text-muted">បង្ហាញ</span>
            <select
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              aria-label="Rows per page"
              className="rounded-lg border border-line bg-white px-2 py-1 text-xs font-semibold text-ink outline-none transition focus:border-accent"
            >
              {pageSizeOptions.map((size) => (
                <option key={size} value={size}>
                  {fmt(size)}
                </option>
              ))}
            </select>
            {perPageLabel && (
              <span className="text-[11px] text-muted">{perPageLabel}</span>
            )}
          </label>
        )}
      </div>

      <nav className="flex items-center gap-1" aria-label="Pagination">
        <button
          type="button"
          onClick={() => onPageChange(Math.max(1, safePage - 1))}
          disabled={safePage <= 1}
          aria-label="Previous page"
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-white text-ink transition hover:bg-surface disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        {compact ? (
          <span className="px-2 text-xs font-semibold text-ink tabular-nums">
            {fmt(safePage)} / {fmt(safeTotalPages)}
          </span>
        ) : (
          tokens.map((token, idx) =>
            token === "ellipsis" ? (
              <span
                key={`ellipsis-${idx}`}
                className="flex h-8 w-7 items-center justify-center text-xs text-muted"
              >
                …
              </span>
            ) : (
              <button
                key={token}
                type="button"
                onClick={() => onPageChange(token)}
                aria-current={token === safePage ? "page" : undefined}
                className={cn(
                  "flex h-8 min-w-8 items-center justify-center rounded-lg border px-2 text-xs transition tabular-nums",
                  token === safePage
                    ? "border-accent bg-accent font-bold text-white shadow-2xs"
                    : "border-line bg-white font-medium text-ink hover:bg-surface"
                )}
              >
                {fmt(token)}
              </button>
            )
          )
        )}

        <button
          type="button"
          onClick={() => onPageChange(Math.min(safeTotalPages, safePage + 1))}
          disabled={safePage >= safeTotalPages}
          aria-label="Next page"
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-white text-ink transition hover:bg-surface disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </nav>
    </div>
  );
}
