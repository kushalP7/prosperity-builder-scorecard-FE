import * as React from "react"
import {
  CheckCircleIcon,
  WarningCircleIcon,
  WarningIcon,
  InfoIcon,
  SpinnerGapIcon,
  XIcon,
} from "@phosphor-icons/react"

export type ToastType = "success" | "error" | "warning" | "info" | "loading"

export interface ToastItem {
  id: string
  type: ToastType
  message: string
  duration?: number
}

type ToastListener = (toasts: ToastItem[]) => void

/** "Done.Next step" becomes "Done. Next step" so two sentences stay readable. */
function readableToastMessage(message: string): string {
  return String(message || "")
    .replace(/([.!?])(?=[A-Za-z])/g, "$1 ")
    .replace(/[ \t]{2,}/g, " ")
    .trim()
}

/** Longer copy stays up longer than a short success, and never longer than 14 seconds. */
function readingTime(message: string, base: number): number {
  const extra = Math.max(0, message.length - 90) * 35
  return Math.min(14000, base + extra)
}

class ToastManager {
  private toasts: ToastItem[] = []
  private listeners: Set<ToastListener> = new Set()

  subscribe(listener: ToastListener) {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  private notify() {
    this.listeners.forEach((listener) => listener([...this.toasts]))
  }

  show(type: ToastType, message: string, duration?: number): string {
    const text = readableToastMessage(message)
    const base = duration ?? (type === "error" || type === "warning" ? 6000 : 4000)
    const visibleFor = type === "loading" ? 0 : (duration ?? readingTime(text, base))
    const id = `t_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`
    const newToast: ToastItem = { id, type, message: text, duration: visibleFor }
    
    // Replace any existing loading toast if adding success/error
    if (type === "success" || type === "error" || type === "warning") {
      this.toasts = this.toasts.filter((t) => t.type !== "loading")
    }

    this.toasts.push(newToast)
    this.notify()

    if (visibleFor > 0 && type !== "loading") {
      setTimeout(() => {
        this.dismiss(id)
      }, visibleFor)
    }

    return id
  }

  dismiss(id: string) {
    this.toasts = this.toasts.filter((t) => t.id !== id)
    this.notify()
  }

  success(message: string, duration?: number) {
    return this.show("success", message, duration)
  }

  error(message: string, duration?: number) {
    return this.show("error", message, duration)
  }

  warning(message: string, duration?: number) {
    return this.show("warning", message, duration)
  }

  info(message: string, duration?: number) {
    return this.show("info", message, duration)
  }

  loading(message: string): string {
    return this.show("loading", message, 0)
  }
}

export const toast = new ToastManager()

export function ToastContainer() {
  const [toasts, setToasts] = React.useState<ToastItem[]>([])

  React.useEffect(() => {
    return toast.subscribe(setToasts)
  }, [])

  if (toasts.length === 0) return null

  return (
    <div className="fixed bottom-5 right-5 z-[9999] flex flex-col gap-2.5 max-w-md w-full pointer-events-none px-4 md:px-0">
      {toasts.map((item) => (
        <div
          key={item.id}
          className={`pointer-events-auto flex items-start justify-between gap-3 px-4 py-3 rounded-xl shadow-lg border text-sm font-medium transition-all transform translate-y-0 animate-in fade-in slide-in-from-bottom-5 ${
            item.type === "success"
              ? "bg-emerald-950/90 text-emerald-100 border-emerald-800/60 backdrop-blur-md"
              : item.type === "error"
              ? "bg-red-950/90 text-red-100 border-red-800/60 backdrop-blur-md"
              : item.type === "warning"
              ? "bg-amber-950/90 text-amber-100 border-amber-800/60 backdrop-blur-md"
              : item.type === "loading"
              ? "bg-slate-900/90 text-slate-100 border-slate-700/60 backdrop-blur-md"
              : "bg-blue-950/90 text-blue-100 border-blue-800/60 backdrop-blur-md"
          }`}
        >
          <div className="flex items-start gap-2.5 min-w-0 flex-1">
            {item.type === "success" && (
              <CheckCircleIcon weight="duotone" className="mt-0.5 h-5 w-5 text-emerald-400 shrink-0" />
            )}
            {item.type === "error" && (
              <WarningCircleIcon weight="duotone" className="mt-0.5 h-5 w-5 text-red-400 shrink-0" />
            )}
            {item.type === "warning" && (
              <WarningIcon weight="duotone" className="mt-0.5 h-5 w-5 text-amber-400 shrink-0" />
            )}
            {item.type === "info" && (
              <InfoIcon weight="duotone" className="mt-0.5 h-5 w-5 text-blue-400 shrink-0" />
            )}
            {item.type === "loading" && (
              <SpinnerGapIcon weight="bold" className="mt-0.5 h-5 w-5 text-primary animate-spin shrink-0" />
            )}
            <span className="block min-w-0 max-h-20 overflow-y-auto whitespace-pre-line break-words leading-5 pr-1">
              {item.message}
            </span>
          </div>

          <button
            onClick={() => toast.dismiss(item.id)}
            className="mt-0.5 p-1 hover:bg-white/10 rounded-lg transition-colors text-white/70 hover:text-white shrink-0"
          >
            <XIcon weight="bold" className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  )
}
