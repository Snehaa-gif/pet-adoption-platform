import { createContext, useCallback, useContext, useState } from "react";

const ToastContext = createContext(() => {});

/** toast("Saved!") or toast("Something failed", "error") */
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const toast = useCallback((message, type = "success") => {
    const id = Math.random().toString(36).slice(2);
    setToasts((list) => [...list, { id, message, type }]);
    setTimeout(() => setToasts((list) => list.filter((t) => t.id !== id)), 3500);
  }, []);

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[60] flex flex-col items-center gap-2 px-4" aria-live="polite">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`rounded-full px-5 py-2.5 text-sm font-bold text-white shadow-lg ${t.type === "error" ? "bg-rose-600" : "bg-stone-900"}`}
            role="status"
          >
            {t.type === "error" ? "⚠️ " : "✓ "}
            {t.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
