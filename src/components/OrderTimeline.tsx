"use client";

import type { Order, OrderStatus } from "@/lib/api";

// Daraz-style tracking timeline for one order. The seller's status
// (Pending -> Processing -> Shipped -> Delivered) drives the steps;
// the log below comes from the order's status history.
const STEPS = [
  { icon: "🧾", label: "Order Placed" },
  { icon: "✅", label: "Confirmed" },
  { icon: "📦", label: "Packed" },
  { icon: "🛵", label: "Out for Delivery" },
  { icon: "🏠", label: "Delivered" },
];

// How many steps are complete for each status, and which step is current.
const PROGRESS: Record<string, { done: number; current: number }> = {
  Pending: { done: 1, current: 1 },
  Processing: { done: 2, current: 2 },
  Shipped: { done: 3, current: 3 },
  Delivered: { done: 5, current: -1 },
};

const LOG_TEXT: Record<string, string> = {
  Pending: "Order placed. Waiting for the seller to confirm.",
  Processing: "Order confirmed and packed by the seller.",
  Shipped: "Your order is out for delivery.",
  Delivered: "Order has been delivered to you.",
  Cancelled: "This order was cancelled.",
};

function fmt(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function OrderTimeline({ order }: { order: Order }) {
  if (order.status === "Cancelled") {
    return (
      <div className="tracking">
        <p className="tracking-cancelled">✕ This order was cancelled.</p>
      </div>
    );
  }

  const { done, current } = PROGRESS[order.status] ?? PROGRESS.Pending;
  const history =
    order.history && order.history.length > 0
      ? order.history
      : order.created_at
        ? [{ status: "Pending" as OrderStatus, created_at: order.created_at }]
        : [];

  return (
    <div className="tracking">
      <div className="tracking-steps">
        {STEPS.map((step, i) => {
          const state =
            i < done && i !== current
              ? "on"
              : i === current
                ? "now"
                : i < done
                  ? "on"
                  : "";
          return (
            <div key={step.label} className={`tracking-step ${state}`}>
              <div className="tracking-dot" aria-hidden="true">
                {step.icon}
              </div>
              <div className="tracking-tick">{state === "on" ? "✓" : ""}</div>
              <label>{step.label}</label>
            </div>
          );
        })}
      </div>
      {history.length > 0 && (
        <div className="tracking-log">
          {[...history].reverse().map((h, i) => (
            <div key={i}>
              {LOG_TEXT[h.status] ?? h.status}
              <span>{fmt(h.created_at)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
