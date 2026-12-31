"use client";

import { useEffect, useState } from "react";
import {
  ApiError,
  getAllOrders,
  Order,
  ORDER_STATUSES,
  OrderStatus,
  orderDate,
  taka,
  updateOrderStatus,
} from "@/lib/api";
import { showToast } from "@/lib/toast";

// Seller orders: one card per order. Status only moves forward —
// Pending -> Processing (Packed) -> Shipped (Out for Delivery) ->
// Delivered. Passed steps are locked and cannot be undone; the
// backend enforces the same rule.
const FLOW: OrderStatus[] = ["Pending", "Processing", "Shipped", "Delivered"];
const STEP_LABEL: Record<string, string> = {
  Pending: "Pending",
  Processing: "Packed",
  Shipped: "Out for Delivery",
  Delivered: "Delivered",
};

export default function SellerOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [filter, setFilter] = useState<"Active" | "All" | OrderStatus>("Active");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<number | string | null>(null);
  const [search, setSearch] = useState("");

  useEffect(() => {
    getAllOrders()
      .then(setOrders)
      .catch((err) =>
        setError(err instanceof ApiError ? err.message : "Could not load orders.")
      )
      .finally(() => setLoading(false));
  }, []);

  async function changeStatus(order: Order, status: OrderStatus) {
    if (status === order.status) return;
    setBusyId(order.id);
    try {
      const updated = await updateOrderStatus(order.id, status);
      setOrders((prev) => prev.map((o) => (o.id === order.id ? updated : o)));
      showToast(`Order #${order.id} is now ${STEP_LABEL[status] ?? status}.`);
    } catch (err) {
      showToast(
        err instanceof ApiError ? err.message : "Could not update the status.",
        "bad"
      );
    } finally {
      setBusyId(null);
    }
  }

  if (loading) return <p className="empty">Loading orders...</p>;
  if (error) return <p className="alert bad" role="alert">{error}</p>;

  const q = search.trim().toLowerCase().replace(/^#/, "");
  const visible = orders.filter((o) => {
    const byStatus =
      filter === "All"
        ? true
        : filter === "Active"
          ? o.status !== "Delivered" && o.status !== "Cancelled"
          : o.status === filter;
    if (!byStatus) return false;
    if (!q) return true;
    return (
      String(o.id).includes(q) ||
      (o.customer_name ?? "").toLowerCase().includes(q) ||
      (o.phone ?? "").includes(q)
    );
  });

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Orders</h1>
          <p>
            Review orders and move each one forward. A passed step cannot be
            undone.
          </p>
        </div>
      </div>

      <div className="field">
        <label htmlFor="order-search">Search orders</label>
        <input
          id="order-search"
          type="search"
          placeholder="Customer name, order number or phone number"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="filter-pills" role="group" aria-label="Filter by status">
        {(["Active", "All", ...ORDER_STATUSES] as const).map((s) => (
          <button
            key={s}
            type="button"
            className={filter === s ? "on" : ""}
            onClick={() => setFilter(s)}
          >
            {s}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <section className="panel">
          <p className="empty">{search.trim() ? "No orders match your search." : "No orders with this status."}</p>
        </section>
      ) : (
        visible.map((o) => {
          const idx = FLOW.indexOf(o.status);
          const busy = busyId === o.id;
          return (
            <section className="panel order-card" key={o.id}>
              <div className="order-card-head">
                <strong>Order #{o.id}</strong>
                <span className={`badge ${o.status}`}>{o.status}</span>
              </div>
              <p className="note">
                {o.customer_name ? `${o.customer_name} · ` : ""}📞 {o.phone} · {o.address} · {orderDate(o)}
              </p>
              <ul className="order-items">
                {(o.items ?? []).map((item, i) => (
                  <li key={i}>
                    {item.name} × {item.quantity} — {taka(item.subtotal)}
                  </li>
                ))}
              </ul>
              <p className="note">
                Total <strong>{taka(o.total)}</strong> ·{" "}
                {o.payment_method === "cod"
                  ? "Cash on Delivery"
                  : o.payment_method}
              </p>

              {o.status !== "Cancelled" && o.status !== "Delivered" && (
                <div className="status-steps">
                  {FLOW.map((s, i) =>
                    i < idx ? (
                      <button
                        key={s}
                        type="button"
                        className="done"
                        disabled
                        title="Already passed — cannot go back"
                      >
                        🔒 ✓ {STEP_LABEL[s]}
                      </button>
                    ) : i === idx ? (
                      <button key={s} type="button" className="now" disabled>
                        {STEP_LABEL[s]}
                      </button>
                    ) : (
                      <button
                        key={s}
                        type="button"
                        disabled={busy}
                        onClick={() => changeStatus(o, s)}
                      >
                        {STEP_LABEL[s]}
                      </button>
                    )
                  )}
                </div>
              )}

              <div className="order-card-actions">
                {o.status === "Cancelled" ? (
                  <span className="order-cancelled-note">✕ Cancelled</span>
                ) : o.status === "Delivered" ? (
                  <span className="order-done-note">
                    ✓ Delivered — complete, locked
                  </span>
                ) : (
                  <>
                    <button
                      type="button"
                      className="btn"
                      disabled={busy}
                      onClick={() => changeStatus(o, FLOW[idx + 1])}
                    >
                      Mark as {STEP_LABEL[FLOW[idx + 1]]} →
                    </button>
                    <button
                      type="button"
                      className="btn danger-ghost"
                      disabled={busy}
                      onClick={() => changeStatus(o, "Cancelled")}
                    >
                      Cancel order
                    </button>
                  </>
                )}
              </div>
            </section>
          );
        })
      )}
    </>
  );
}
