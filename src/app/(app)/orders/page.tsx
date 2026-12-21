"use client";

import { Fragment, useEffect, useState } from "react";
import {
  ApiError,
  getMyOrders,
  getOrder,
  Order,
  ORDER_STATUSES,
  OrderStatus,
  orderDate,
  taka,
} from "@/lib/api";
import OrderTimeline from "@/components/OrderTimeline";

// Customer orders: status filter, status badges, click an order to see items.
export default function MyOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [filter, setFilter] = useState<"All" | OrderStatus>("All");
  const [openId, setOpenId] = useState<number | string | null>(null);
  const [detail, setDetail] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [placed, setPlaced] = useState("");

  useEffect(() => {
    const justPlaced = sessionStorage.getItem("agrimart:orderPlaced");
    if (justPlaced) {
      setPlaced(justPlaced);
      sessionStorage.removeItem("agrimart:orderPlaced");
    }
    getMyOrders()
      .then(setOrders)
      .catch((err) =>
        setError(err instanceof ApiError ? err.message : "Could not load your orders.")
      )
      .finally(() => setLoading(false));
  }, []);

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
      setDetail(order); // fall back to the list data
    }
  }

  if (loading) return <p className="empty">Loading your orders...</p>;
  if (error) return <p className="alert bad" role="alert">{error}</p>;

  const visible =
    filter === "All" ? orders : orders.filter((o) => o.status === filter);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>My orders</h1>
          <p>Everything you have ordered so far.</p>
        </div>
      </div>

      {placed && (
        <p className="alert ok" role="status">
          Order #{placed} placed successfully. Pay in cash when it arrives.
        </p>
      )}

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
                  <th>Date</th>
                  <th>Items</th>
                  <th>Total</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((o) => (
                  <Fragment key={o.id}>
                    <tr
                      className="clickable"
                      onClick={() => toggleDetail(o)}
                      title="Click to track this order"
                    >
                      <td>#{o.id}</td>
                      <td>{orderDate(o)}</td>
                      <td>{o.items ? o.items.length : "—"}</td>
                      <td>{taka(o.total)}</td>
                      <td>
                        <span className={`badge ${o.status}`}>{o.status}</span>
                      </td>
                    </tr>
                    {openId === o.id && (
                      <tr>
                        <td colSpan={5}>
                          <OrderTimeline order={detail ?? o} />
                          <strong>Items in order #{o.id}</strong>
                          <ul className="order-items">
                            {(detail?.items ?? o.items ?? []).map((item, i) => (
                              <li key={i}>
                                {item.name} × {item.quantity} — {taka(item.subtotal)}
                              </li>
                            ))}
                          </ul>
                          <p className="note">
                            Deliver to: {o.address} · {o.phone} · Payment:{" "}
                            {o.payment_method === "cod"
                              ? "Cash on Delivery"
                              : o.payment_method}
                          </p>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
