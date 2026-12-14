"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ApiError,
  getAllOrders,
  getProducts,
  Order,
  orderCustomer,
  orderDate,
  Product,
  taka,
} from "@/lib/api";

// Seller dashboard: sales, orders, low stock, recent orders.
export default function SellerDashboard() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([getAllOrders(), getProducts()])
      .then(([o, p]) => {
        setOrders(o);
        setProducts(p);
      })
      .catch((err) =>
        setError(err instanceof ApiError ? err.message : "Could not load the dashboard.")
      )
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p className="empty">Loading your dashboard...</p>;
  if (error) return <p className="alert bad" role="alert">{error}</p>;

  const sales = orders
    .filter((o) => o.status === "Delivered")
    .reduce((sum, o) => sum + o.total, 0);
  const pending = orders.filter((o) => o.status === "Pending").length;
  const lowStock = products.filter((p) => p.stock <= 10);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Seller dashboard</h1>
          <p>Sales, orders and stock at a glance.</p>
        </div>
      </div>

      <section className="stats" aria-label="Sales summary">
        <div className="stat">
          <span>Total sales</span>
          <strong>{taka(sales)}</strong>
        </div>
        <div className="stat">
          <span>All orders</span>
          <strong>{orders.length}</strong>
        </div>
        <div className="stat">
          <span>Pending orders</span>
          <strong>{pending}</strong>
        </div>
        <div className="stat warn">
          <span>Low stock items</span>
          <strong>{lowStock.length}</strong>
        </div>
      </section>

      <section className="panel">
        <h2>Recent orders</h2>
        {orders.length === 0 ? (
          <p className="empty">No orders yet.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Date</th>
                  <th>Total</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {orders.slice(0, 5).map((o) => (
                  <tr key={o.id}>
                    <td>#{o.id}</td>
                    <td>{orderCustomer(o)}</td>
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
            <Link href="/seller/orders">View all orders</Link>
          </p>
        )}
      </section>

      <section className="panel">
        <h2>Running low on stock</h2>
        {lowStock.length === 0 ? (
          <p className="empty">All products are well stocked.</p>
        ) : (
          <ul className="low-list">
            {lowStock.map((p) => (
              <li key={p.id}>
                {p.image_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.image_url} alt="" className="thumb" />
                ) : (
                  <span className="thumb thumb-ph" aria-hidden="true">
                    {p.name.charAt(0).toUpperCase()}
                  </span>
                )}
                <span className="low-name">{p.name}</span>
                <span className="badge Pending">{p.stock} left</span>
              </li>
            ))}
          </ul>
        )}
        <p>
          <Link href="/seller/products">Manage products</Link>
        </p>
      </section>

      <section aria-label="Quick links">
        <div className="quick">
          <Link href="/seller/products">
            Manage products<small>Add, edit or remove items</small>
          </Link>
          <Link href="/seller/orders">
            Orders<small>Update order status</small>
          </Link>
        </div>
      </section>
    </>
  );
}
