import { createContext, useContext } from "react"

// open dialog hides everything behind it, so sheets render the toast themselves

export const ToastContext = createContext<string | null>(null)

export function Toast({ message }: { message: string | null }) {
  return (
    <div className="toast-region" role="status" aria-live="polite">
      {message && <div className="toast">{message}</div>}
    </div>
  )
}

export function SheetToast() {
  return <Toast message={useContext(ToastContext)} />
}
