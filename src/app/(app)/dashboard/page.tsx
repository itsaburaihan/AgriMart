"use client";

import Link from "next/link";
import { useRole } from "@/components/RoleContext";
import { initialOrders, initialProducts, taka } from "@/lib/mockData";

export default function DashboardPage() {
  const role = useRole();
  const isAdmin = role === "admin";

  const orders = isAdmin ? initialOrders : initialOrders.filter((o) => o.mine);
  const delivered = orders.filter((o) => o.status === "Delivered");
  const money = delivered.reduce((sum, o) => sum + o.total, 0);
  const lowStock = initialProducts.filter((p) => p.stock <= 10);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{isAdmin ? "Seller dashboard" : "Your dashboard"}</h1>
          <p>
            {isAdmin
              ? "Sales, orders and stock at a glance."
              : "Track your orders and spending."}
          </p>
        </div>
      </div>

      <section className="stats">
        <div className="stat">
          <span>{isAdmin ? "Total sales" : "Total spent"}</span>
          <strong>{taka(money)}</strong>
        </div>
        <div className="stat">
          <span>{isAdmin ? "All orders" : "My orders"}</span>
          <strong>{orders.length}</strong>
        </div>
        <div className="stat">
          <span>{isAdmin ? "Pending orders" : "In progress"}</span>
          <strong>
            {orders.filter((o) => ["Pending", "Processing", "Shipped"].includes(o.status)).length}
          </strong>
        </div>
        {isAdmin && (
          <div className="stat warn">
            <span>Low stock items</span>
            <strong>{lowStock.length}</strong>
          </div>
        )}
      </section>

      <section className="panel">
        <h2>Recent orders</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Order</th>
                {isAdmin && <th>Customer</th>}
                <th>Date</th>
                <th>Total</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {orders.slice(0, 5).map((o) => (
                <tr key={o.id}>
                  <td>{o.id}</td>
                  {isAdmin && <td>{o.customer}</td>}
                  <td>{o.date}</td>
                  <td>{taka(o.total)}</td>
                  <td><span className={`badge ${o.status}`}>{o.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p><Link href="/orders">View all orders</Link></p>
      </section>

      {isAdmin && (
        <section className="panel">
          <h2>Running low on stock</h2>
          {lowStock.length === 0 ? (
            <p className="empty">All products are well stocked.</p>
          ) : (
            <ul>
              {lowStock.map((p) => (
                <li key={p.id}>
                  {p.name}: <span className="low">{p.stock} left</span>
                </li>
              ))}
            </ul>
          )}
          <p><Link href="/products">Manage products</Link></p>
        </section>
      )}
    </>
  );
}
