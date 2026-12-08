"use client";

import { useState } from "react";
import { useRole } from "@/components/RoleContext";
import { initialOrders, Order, OrderStatus, statuses, taka } from "@/lib/mockData";

export default function OrdersPage() {
  const role = useRole();
  const isAdmin = role === "admin";

  const [orders, setOrders] = useState<Order[]>(initialOrders);
  const [filter, setFilter] = useState<"All" | OrderStatus>("All");

  // Customers only see their own orders. Only the seller can change a status.
  const mine = isAdmin ? orders : orders.filter((o) => o.mine);
  const visible = filter === "All" ? mine : mine.filter((o) => o.status === filter);

  function changeStatus(id: string, status: OrderStatus) {
    setOrders(orders.map((o) => (o.id === id ? { ...o, status } : o)));
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{isAdmin ? "Orders" : "My orders"}</h1>
          <p>{isAdmin ? "Review orders and update their status." : "Everything you have ordered so far."}</p>
        </div>
      </div>

      <div className="toolbar">
        <select aria-label="Filter by status" value={filter}
          onChange={(e) => setFilter(e.target.value as "All" | OrderStatus)}>
          <option>All</option>
          {statuses.map((s) => <option key={s}>{s}</option>)}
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
                  {isAdmin && <th>Customer</th>}
                  <th>Date</th>
                  <th>Items</th>
                  <th>Total</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((o) => (
                  <tr key={o.id}>
                    <td>{o.id}</td>
                    {isAdmin && <td>{o.customer}</td>}
                    <td>{o.date}</td>
                    <td>{o.items}</td>
                    <td>{taka(o.total)}</td>
                    <td>
                      {isAdmin ? (
                        <select aria-label={`Status of ${o.id}`} value={o.status}
                          onChange={(e) => changeStatus(o.id, e.target.value as OrderStatus)}>
                          {statuses.map((s) => <option key={s}>{s}</option>)}
                        </select>
                      ) : (
                        <span className={`badge ${o.status}`}>{o.status}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
