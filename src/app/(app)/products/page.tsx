"use client";

import { FormEvent, useState } from "react";
import Field from "@/components/Field";
import { useRole } from "@/components/RoleContext";
import { categories, initialProducts, Product, taka } from "@/lib/mockData";

export default function ProductsPage() {
  const role = useRole();
  const isAdmin = role === "admin";

  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [cart, setCart] = useState(0);
  const [form, setForm] = useState({ name: "", category: categories[0], price: "", stock: "" });
  const [error, setError] = useState("");

  const visible = products.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) &&
      (category === "All" || p.category === category)
  );

  function addProduct(e: FormEvent) {
    e.preventDefault();
    const price = Number(form.price);
    const stock = Number(form.stock);
    if (form.name.trim().length < 2) return setError("Enter the product name.");
    if (!(price > 0)) return setError("Enter a price greater than 0.");
    if (!(stock >= 0) || form.stock === "") return setError("Enter the stock quantity.");

    setProducts([
      { id: Date.now(), name: form.name.trim(), category: form.category, price, stock },
      ...products,
    ]);
    setForm({ name: "", category: categories[0], price: "", stock: "" });
    setError("");
    setShowForm(false);
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Products</h1>
          <p>{isAdmin ? "Add and review the items you sell." : "Browse everything AgriMart sells."}</p>
        </div>
        {isAdmin ? (
          <button className="btn inline" onClick={() => setShowForm(!showForm)}>
            {showForm ? "Close form" : "Add product"}
          </button>
        ) : (
          <strong>Cart: {cart} item{cart === 1 ? "" : "s"}</strong>
        )}
      </div>

      {isAdmin && showForm && (
        <section className="panel">
          <h2>New product</h2>
          {error && <p className="alert bad" role="alert">{error}</p>}
          <form onSubmit={addProduct} noValidate>
            <div className="form-grid">
              <Field id="p-name" label="Name" value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })} />
              <div className="field">
                <label htmlFor="p-cat">Category</label>
                <select id="p-cat" value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  style={{ width: "100%", padding: ".75rem", font: "inherit", border: "1.5px solid var(--line)", borderRadius: 6 }}>
                  {categories.map((c) => <option key={c}>{c}</option>)}
                </select>
              </div>
              <Field id="p-price" label="Price (৳)" type="number" min="0" value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })} />
              <Field id="p-stock" label="Stock" type="number" min="0" value={form.stock}
                onChange={(e) => setForm({ ...form, stock: e.target.value })} />
            </div>
            <button className="btn inline" type="submit">Save product</button>
          </form>
        </section>
      )}

      <div className="toolbar">
        <input
          type="search"
          placeholder="Search products"
          aria-label="Search products"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select aria-label="Filter by category" value={category} onChange={(e) => setCategory(e.target.value)}>
          <option>All</option>
          {categories.map((c) => <option key={c}>{c}</option>)}
        </select>
      </div>

      <section className="panel">
        {visible.length === 0 ? (
          <p className="empty">No products match your search.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Stock</th>
                  {!isAdmin && <th></th>}
                </tr>
              </thead>
              <tbody>
                {visible.map((p) => (
                  <tr key={p.id}>
                    <td>{p.name}</td>
                    <td>{p.category}</td>
                    <td>{taka(p.price)}</td>
                    <td className={p.stock <= 10 ? "low" : ""}>{p.stock}</td>
                    {!isAdmin && (
                      <td>
                        <button className="btn inline ghost" disabled={p.stock === 0}
                          onClick={() => setCart(cart + 1)}>
                          Add to cart
                        </button>
                      </td>
                    )}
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
