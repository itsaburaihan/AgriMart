"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ApiError, getMe, getMyOrders, Order, orderDate, taka, User } from "@/lib/api";

// Customer dashboard: welcome, stats, recent orders, quick links.
export default function CustomerDashboard() {
  const [user, setUser] = useState<User | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([getMe(), getMyOrders()])
      .then(([u, o]) => {
        setUser(u);
        setOrders(o);
      })
      .catch((err) =>
        setError(err instanceof ApiError ? err.message : "Could not load your dashboard.")
      )
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p className="empty">Loading your dashboard...</p>;
  if (error) return <p className="alert bad" role="alert">{error}</p>;

  const inProgress = orders.filter((o) =>
    ["Pending", "Processing", "Shipped"].includes(o.status)
  ).length;
  const spent = orders
    .filter((o) => o.status === "Delivered")
    .reduce((sum, o) => sum + o.total, 0);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Welcome back, {user?.name ?? "friend"}</h1>
          <p>Track your orders and spending, all in one place.</p>
        </div>
      </div>

      <section className="stats" aria-label="Your summary">
        <div className="stat">
          <span>My orders</span>
          <strong>{orders.length}</strong>
        </div>
        <div className="stat">
          <span>In progress</span>
          <strong>{inProgress}</strong>
        </div>
        <div className="stat">
          <span>Total spent</span>
          <strong>{taka(spent)}</strong>
        </div>
      </section>

      <section className="panel">
        <h2>Recent orders</h2>
        {orders.length === 0 ? (
          <p className="empty">
            You have not ordered anything yet.{" "}
            <Link href="/products">Browse products</Link> to place your first order.
          </p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Date</th>
                  <th>Total</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {orders.slice(0, 5).map((o) => (
                  <tr key={o.id}>
                    <td>
                      <Link href={`/orders`}>#{o.id}</Link>
                    </td>
                    <td>{orderDate(o)}</td>
                    <td>{taka(o.total)}</td>
                    <td>
                      <span className={`badge ${o.status}`}>{o.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {orders.length > 0 && (
          <p>
            <Link href="/orders">View all orders</Link>
          </p>
        )}
      </section>

      <section aria-label="Quick links">
        <div className="quick">
          <Link href="/products">
            Browse products<small>Fresh stock from the farm</small>
          </Link>
          <Link href="/cart">
            My cart<small>Review items and check out</small>
          </Link>
          <Link href="/orders">
            My orders<small>Track every delivery</small>
          </Link>
          <Link href="/profile">
            Profile<small>Name, phone and address</small>
          </Link>
        </div>
      </section>
    </>
  );
}
