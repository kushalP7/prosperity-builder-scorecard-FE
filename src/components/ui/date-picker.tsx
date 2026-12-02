"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { CalendarBlankIcon } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";

export interface DatePickerProps {
  /** YYYY-MM-DD, or "" for no date. */
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  /** YYYY-MM-DD bounds (inclusive); days outside them are disabled. */
  min?: string;
  max?: string;
  align?: "left" | "right";
  size?: "sm" | "md";
  disabled?: boolean;
  className?: string;
  buttonClassName?: string;
}

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const pad = (n: number) => String(n).padStart(2, "0");
const toDateString = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`;

function parseDate(value: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || "");
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
}

/** Shared single-date picker (YYYY-MM-DD) styled to match `Dropdown`. */
export function DatePicker({
  value,
  onChange,
  placeholder = "Select date",
  min,
  max,
  align = "left",
  size = "sm",
  disabled = false,
  className,
  buttonClassName,
}: DatePickerProps) {
  const [isOpen, setIsOpen] = React.useState(false);
  const [mounted, setMounted] = React.useState(false);
  const [menuStyle, setMenuStyle] = React.useState<React.CSSProperties>({});
  const triggerRef = React.useRef<HTMLDivElement>(null);
  const menuRef = React.useRef<HTMLDivElement>(null);

  const selected = React.useMemo(() => parseDate(value), [value]);
  const [viewDate, setViewDate] = React.useState<Date>(() => selected || new Date());

  React.useEffect(() => setMounted(true), []);

  // Re-center the calendar on the selected date (or today) each time it opens.
  React.useEffect(() => {
    if (isOpen) setViewDate(selected || new Date());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const updateMenuPosition = React.useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const style: React.CSSProperties = { position: "fixed", zIndex: 100, top: rect.bottom + 6 };
    if (align === "right") {
      style.right = window.innerWidth - rect.right;
      style.left = "auto";
    } else {
      style.left = rect.left;
      style.right = "auto";
    }
    setMenuStyle(style);
  }, [align]);

  React.useEffect(() => {
    if (!isOpen) return;
    updateMenuPosition();

    const onMouseDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (!triggerRef.current?.contains(target) && !menuRef.current?.contains(target)) {
        setIsOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };
    const onReposition = () => updateMenuPosition();

    document.addEventListener("mousedown", onMouseDown);
    document.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", onReposition);
    window.addEventListener("scroll", onReposition, true);
    return () => {
      document.removeEventListener("mousedown", onMouseDown);
      document.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", onReposition);
      window.removeEventListener("scroll", onReposition, true);
    };
  }, [isOpen, updateMenuPosition]);

  const viewYear = viewDate.getFullYear();
  const viewMonth = viewDate.getMonth();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();
  const selectedDay =
    selected && selected.getFullYear() === viewYear && selected.getMonth() === viewMonth
      ? selected.getDate()
      : null;

  const isOutOfRange = (dateStr: string) => (!!min && dateStr < min) || (!!max && dateStr > max);

  const today = new Date();
  const todayStr = toDateString(today.getFullYear(), today.getMonth(), today.getDate());

  const pick = (dateStr: string) => {
    onChange(dateStr);
    setIsOpen(false);
  };

  const label = selected
    ? selected.toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" })
    : placeholder;

  const sizeStyles = {
    sm: "px-3 py-1.5 text-xs rounded-xl",
    md: "px-3.5 py-2.5 text-xs rounded-xl",
  };

  const menu =
    isOpen && mounted
      ? createPortal(
          <div
            ref={menuRef}
            style={menuStyle}
            className="w-72 bg-white rounded-2xl shadow-2xl border border-slate-200/90 p-4 animate-in fade-in zoom-in-95 duration-150 space-y-3"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <div className="font-extrabold text-xs text-slate-900">
                {MONTHS[viewMonth]}, {viewYear}
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-label="Previous month"
                  onClick={() => setViewDate(new Date(viewYear, viewMonth - 1, 1))}
                  className="w-6 h-6 rounded-lg border border-slate-200 flex items-center justify-center hover:bg-slate-100 text-slate-600 font-bold transition-colors cursor-pointer"
                >
                  &lsaquo;
                </button>
                <button
                  type="button"
                  aria-label="Next month"
                  onClick={() => setViewDate(new Date(viewYear, viewMonth + 1, 1))}
                  className="w-6 h-6 rounded-lg border border-slate-200 flex items-center justify-center hover:bg-slate-100 text-slate-600 font-bold transition-colors cursor-pointer"
                >
                  &rsaquo;
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-slate-400 uppercase">
              {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((d) => (
                <span key={d}>{d}</span>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1 text-center text-xs">
              {Array.from({ length: firstDayOfWeek }).map((_, i) => (
                <div key={`empty-${i}`} className="w-8 h-8" />
              ))}
              {Array.from({ length: daysInMonth }).map((_, i) => {
                const day = i + 1;
                const dateStr = toDateString(viewYear, viewMonth, day);
                const isSelected = selectedDay === day;
                const blocked = isOutOfRange(dateStr);
                return (
                  <button
                    key={day}
                    type="button"
                    disabled={blocked}
                    onClick={() => pick(dateStr)}
                    className={cn(
                      "w-8 h-8 rounded-lg font-bold flex items-center justify-center transition-all cursor-pointer",
                      isSelected ? "bg-[#B5111B] text-white shadow-xs" : "hover:bg-slate-100 text-slate-700",
                      blocked && "opacity-30 cursor-not-allowed hover:bg-transparent",
                    )}
                  >
                    {day}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between border-t border-slate-100 pt-2.5 text-[11px]">
              <button
                type="button"
                disabled={isOutOfRange(todayStr)}
                onClick={() => pick(todayStr)}
                className="font-bold text-[#B5111B] hover:underline cursor-pointer disabled:opacity-40 disabled:no-underline disabled:cursor-not-allowed"
              >
                Set Today
              </button>
              <button
                type="button"
                onClick={() => pick("")}
                className="font-semibold text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                Clear
              </button>
            </div>
          </div>,
          document.body,
        )
      : null;

  return (
    <div ref={triggerRef} className={cn("relative inline-block text-left", className)}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => setIsOpen((o) => !o)}
        className={cn(
          "border transition-all cursor-pointer flex items-center justify-between gap-2 shadow-2xs bg-white hover:bg-slate-50/80 select-none whitespace-nowrap",
          sizeStyles[size],
          isOpen
            ? "border-[#B5111B] ring-2 ring-[#B5111B]/15 text-slate-900 font-medium"
            : selected
              ? "border-[#B5111B] text-[#B5111B] ring-1 ring-[#B5111B]/20 bg-red-50/20 font-bold"
              : "border-slate-200 text-slate-800 hover:border-slate-300 font-medium",
          disabled && "opacity-50 cursor-not-allowed",
          buttonClassName,
        )}
      >
        <span className={cn("truncate", !selected && "text-slate-500")}>{label}</span>
        <CalendarBlankIcon weight="duotone" className="w-3.5 h-3.5 text-slate-400 shrink-0" />
      </button>
      {menu}
    </div>
  );
}
