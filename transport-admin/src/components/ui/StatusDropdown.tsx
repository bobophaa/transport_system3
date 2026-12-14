"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export interface StatusOption<T extends string> {
  value: T;
  label: string;
  hint: string;
  dotClass: string;
}

export interface StatusTriggerStyle {
  label: string;
  dotClass: string;
  pillClass: string;
}

interface StatusDropdownProps<T extends string> {
  value: T;
  options: Array<StatusOption<T>>;
  triggerMeta: Record<T, StatusTriggerStyle>;
  menuTitle?: string;
  ariaLabel?: string;
  loading?: boolean;
  onChange: (value: T) => void;
}

export default function StatusDropdown<T extends string>({
  value,
  options,
  triggerMeta,
  menuTitle = "ប្តូរស្ថានភាព",
  ariaLabel = "Status options",
  loading = false,
  onChange,
}: StatusDropdownProps<T>) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<{
    top: number;
    left: number;
    openUp: boolean;
  }>({ top: 0, left: 0, openUp: false });

  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const updatePosition = useCallback(() => {
    const btn = triggerRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const menuWidth = 216;
    const estimatedMenuHeight = 44 + options.length * 52;
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUp =
      spaceBelow < estimatedMenuHeight && rect.top > estimatedMenuHeight;

    const left = Math.min(
      window.innerWidth - menuWidth - 12,
      Math.max(12, rect.right - menuWidth)
    );
    const top = openUp ? rect.top - 6 : rect.bottom + 6;
    setCoords({ top, left, openUp });
  }, [options.length]);

  useEffect(() => {
    if (!open) return;
    updatePosition();

    function handlePointerDown(e: MouseEvent) {
      const target = e.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }

    function handleViewportChange() {
      updatePosition();
    }

    document.addEventListener("mousedown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("resize", handleViewportChange);
    window.addEventListener("scroll", handleViewportChange, true);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("resize", handleViewportChange);
      window.removeEventListener("scroll", handleViewportChange, true);
    };
  }, [open, updatePosition]);

  const current = triggerMeta[value] ?? Object.values<StatusTriggerStyle>(triggerMeta)[0];

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        disabled={loading}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          "inline-flex min-w-[110px] items-center justify-between gap-2 rounded-xl border px-2.5 py-1.5 text-xs font-semibold shadow-2xs transition outline-none focus-visible:ring-2 focus-visible:ring-accent/30 disabled:cursor-not-allowed disabled:opacity-60",
          current.pillClass,
          open && "ring-2 ring-accent/25"
        )}
      >
        <span className="inline-flex items-center gap-1.5 truncate">
          {loading ? (
            <Loader2 className="h-3 w-3 shrink-0 animate-spin" />
          ) : (
            <span
              className={cn("h-2 w-2 shrink-0 rounded-full", current.dotClass)}
            />
          )}
          <span className="truncate">{current.label}</span>
        </span>
        <ChevronDown
          className={cn(
            "h-3.5 w-3.5 shrink-0 opacity-70 transition-transform duration-150",
            open && "rotate-180"
          )}
        />
      </button>

      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={menuRef}
            role="listbox"
            aria-label={ariaLabel}
            style={{
              position: "fixed",
              top: coords.top,
              left: coords.left,
              width: 216,
              transform: coords.openUp ? "translateY(-100%)" : undefined,
            }}
            className="z-50 rounded-2xl border border-line bg-white p-1.5 shadow-xl ring-1 ring-black/5"
          >
            <div className="px-2.5 py-1 text-[10px] font-bold tracking-wider text-muted uppercase">
              {menuTitle}
            </div>
            <div className="space-y-0.5">
              {options.map((opt) => {
                const selected = value === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onClick={() => {
                      setOpen(false);
                      if (!selected) onChange(opt.value);
                    }}
                    className={cn(
                      "flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left transition",
                      selected
                        ? "bg-surface font-semibold text-ink"
                        : "text-ink hover:bg-surface/70"
                    )}
                  >
                    <div className="flex min-w-0 items-start gap-2.5">
                      <span
                        className={cn(
                          "mt-1 h-2 w-2 shrink-0 rounded-full",
                          opt.dotClass
                        )}
                      />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-ink">
                          {opt.label}
                        </p>
                        <p className="truncate text-[10px] text-muted">
                          {opt.hint}
                        </p>
                      </div>
                    </div>
                    {selected && (
                      <Check className="h-3.5 w-3.5 shrink-0 text-accent" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
