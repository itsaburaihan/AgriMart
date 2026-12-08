"use client";

import { useEffect, useState } from "react";
import {
  ApiError,
  getAllOrders,
  getOrder,
  Order,
  ORDER_STATUSES,
  OrderStatus,
  orderCustomer,
  orderDate,
  taka,
  updateOrderStatus,
} from "@/lib/api";

// Seller orders: all orders with customer names, status dropdown per order.
export default function SellerOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [filter, setFilter] = useState<"All" | OrderStatus>("All");
  const [openId, setOpenId] = useState<number | string | null>(null);
  const [detail, setDetail] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<number | string | null>(null);

  useEffect(() => {
    getAllOrders()
      .then(setOrders)
      .catch((err) =>
        setError(err instanceof ApiError ? err.message : "Could not load orders.")
      )
      .finally(() => setLoading(false));
  }, []);

  async function changeStatus(order: Order, status: OrderStatus) {
    setBusyId(order.id);
    try {
      const updated = await updateOrderStatus(order.id, status);
      setOrders(orders.map((o) => (o.id === order.id ? updated : o)));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not update the status.");
    } finally {
      setBusyId(null);
    }
  }

  async function toggleDetail(order: Order) {
    if (openId === order.id) {
      setOpenId(null);
      setDetail(null);
      return;
    }
    setOpenId(order.id);
    try {
      setDetail(await getOrder(order.id));
    } catch {
      setDetail(order);
    }
  }

  if (loading) return <p className="empty">Loading orders...</p>;
  if (error) return <p className="alert bad" role="alert">{error}</p>;

  const visible =
    filter === "All" ? orders : orders.filter((o) => o.status === filter);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Orders</h1>
          <p>Review orders and update their status.</p>
        </div>
      </div>

      <div className="toolbar">
        <select
          aria-label="Filter by status"
          value={filter}
          onChange={(e) => setFilter(e.target.value as "All" | OrderStatus)}
        >
          <option>All</option>
          {ORDER_STATUSES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </div>

      <section className="panel">
        {visible.length === 0 ? (
          <p className="empty">No orders with this status.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Date</th>
                  <th>Items</th>
                  <th>Total</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((o) => (
                  <tr key={o.id}>
                    <td>
                      <button
                        type="button"
                        className="btn ghost small"
                        onClick={() => toggleDetail(o)}
                        aria-expanded={openId === o.id}
                      >
                        #{o.id}
                      </button>
                    </td>
                    <td>{orderCustomer(o)}</td>
                    <td>{orderDate(o)}</td>
                    <td>{o.items ? o.items.length : "—"}</td>
                    <td>{taka(o.total)}</td>
                    <td>
                      <select
                        aria-label={`Status of order ${o.id}`}
                        value={o.status}
                        disabled={busyId === o.id}
                        onChange={(e) =>
                          changeStatus(o, e.target.value as OrderStatus)
                        }
                      >
                        {ORDER_STATUSES.map((s) => (
                          <option key={s}>{s}</option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {openId !== null && detail && (
        <section className="panel" aria-label={`Order ${detail.id} details`}>
          <h2>Order #{detail.id}</h2>
          <ul className="order-items">
            {(detail.items ?? []).map((item, i) => (
              <li key={i}>
                {item.name} × {item.quantity} — {taka(item.subtotal)}
              </li>
            ))}
          </ul>
          <p className="note">
            Deliver to: {detail.address} · {detail.phone} · Payment:{" "}
            {detail.payment_method === "cod" ? "Cash on Delivery" : detail.payment_method}
          </p>
        </section>
      )}
    </>
  );
}
