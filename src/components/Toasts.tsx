"use client";

import { useEffect, useState } from "react";
import type { ToastType } from "@/lib/toast";

type Toast = { id: number; message: string; type: ToastType };

// Pop-up messages in the bottom-right corner. Mounted once in the root
// layout; pages trigger them with showToast() from lib/toast.
export default function Toasts() {
  const [toasts, setToasts] = useState<Toast[]>([]);

  useEffect(() => {
    let nextId = 1;
    function onToast(e: Event) {
      const { message, type } = (e as CustomEvent).detail as {
        message: string;
        type: ToastType;
      };
      const id = nextId++;
      setToasts((prev) => [...prev.slice(-2), { id, message, type }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3500);
    }
    window.addEventListener("agrimart:toast", onToast);
    return () => window.removeEventListener("agrimart:toast", onToast);
  }, []);

  if (toasts.length === 0) return null;

  return (
    <div className="toasts" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`toast ${t.type}`} role="status">
          <span className="toast-icon" aria-hidden="true">
            {t.type === "ok" ? "✓" : "!"}
          </span>
          {t.message}
        </div>
      ))}
    </div>
  );
}
