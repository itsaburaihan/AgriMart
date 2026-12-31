"use client";

import { FormEvent, useEffect, useState } from "react";
import Field from "@/components/Field";
import {
  ApiError,
  CATEGORIES,
  createProduct,
  deleteProduct,
  getProducts,
  Product,
  ProductInput,
  taka,
  updateProduct,
} from "@/lib/api";
import { showToast } from "@/lib/toast";

const EMPTY_FORM: ProductInput & { id?: number } = {
  name: "",
  category: CATEGORIES[0],
  description: "",
  price: 0,
  unit: "kg",
  stock: 0,
  image_url: "",
};

// Seller product management: list + add/edit form (all product fields) + delete.
export default function SellerProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null);

  function refresh() {
    setLoading(true);
    getProducts()
      .then(setProducts)
      .catch((err) =>
        setError(err instanceof ApiError ? err.message : "Could not load products.")
      )
      .finally(() => setLoading(false));
  }

  useEffect(refresh, []);

  function openAdd() {
    setForm(EMPTY_FORM);
    setFormError("");
    setShowForm(true);
  }

  function openEdit(p: Product) {
    setForm({
      id: p.id,
      name: p.name,
      category: p.category,
      description: p.description ?? "",
      price: p.price,
      unit: p.unit,
      stock: p.stock,
      image_url: p.image_url ?? "",
    });
    setFormError("");
    setShowForm(true);
  }

  function validate(): boolean {
    if (form.name.trim().length < 2) return setFormError("Enter the product name."), false;
    if (!(form.price > 0)) return setFormError("Enter a price greater than 0."), false;
    if (!form.unit.trim()) return setFormError("Enter the unit (kg, piece, litre...)."), false;
    if (!(form.stock >= 0)) return setFormError("Enter the stock quantity."), false;
    return true;
  }

  async function onSave(e: FormEvent) {
    e.preventDefault();
    setFormError("");
    if (!validate()) return;

    const body: ProductInput = {
      name: form.name.trim(),
      category: form.category,
      description: form.description?.trim() || undefined,
      price: Number(form.price),
      unit: form.unit.trim(),
      stock: Number(form.stock),
      image_url: form.image_url?.trim() || undefined,
    };
    setSaving(true);
    try {
      if (form.id) {
        await updateProduct(form.id, body);
        showToast(`${body.name} updated successfully.`);
      } else {
        await createProduct(body);
        showToast(`${body.name} added successfully.`);
      }
      setShowForm(false);
      setForm(EMPTY_FORM);
      refresh();
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : "Could not save the product.");
    } finally {
      setSaving(false);
    }
  }

  async function onDelete(id: number) {
    setDeletingId(id);
    try {
      await deleteProduct(id);
      showToast("Product deleted.");
      setConfirmDelete(null);
      refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not delete the product.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Manage products</h1>
          <p>Add and review the items you sell.</p>
        </div>
        <button className="btn inline" type="button" onClick={openAdd}>
          Add product
        </button>
      </div>

      {error && <p className="alert bad" role="alert">{error}</p>}

      {showForm && (
        <section className="panel">
          <h2>{form.id ? `Edit product #${form.id}` : "New product"}</h2>
          {formError && <p className="alert bad" role="alert">{formError}</p>}
          <form onSubmit={onSave} noValidate>
            <div className="form-grid">
              <Field
                id="p-name"
                label="Name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
              <div className="field">
                <label htmlFor="p-cat">Category</label>
                <select
                  id="p-cat"
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                >
                  {CATEGORIES.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </div>
              <Field
                id="p-price"
                label="Price (৳)"
                type="number"
                min="0"
                value={String(form.price)}
                onChange={(e) => setForm({ ...form, price: Number(e.target.value) })}
              />
              <Field
                id="p-unit"
                label="Unit (kg, piece, litre, packet, bag)"
                value={form.unit}
                onChange={(e) => setForm({ ...form, unit: e.target.value })}
              />
              <Field
                id="p-stock"
                label="Stock"
                type="number"
                min="0"
                value={String(form.stock)}
                onChange={(e) => setForm({ ...form, stock: Number(e.target.value) })}
              />
              <Field
                id="p-img"
                label="Image URL (optional)"
                type="url"
                value={form.image_url ?? ""}
                onChange={(e) => setForm({ ...form, image_url: e.target.value })}
              />
            </div>
            <div className="field">
              <label htmlFor="p-desc">Description (optional)</label>
              <textarea
                id="p-desc"
                rows={2}
                value={form.description ?? ""}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>
            <button className="btn inline" type="submit" disabled={saving}>
              {saving ? "Saving..." : "Save product"}
            </button>{" "}
            <button
              className="btn ghost inline"
              type="button"
              onClick={() => setShowForm(false)}
            >
              Cancel
            </button>
          </form>
        </section>
      )}

      {loading ? (
        <p className="empty">Loading products...</p>
      ) : products.length === 0 ? (
        <p className="empty">No products yet. Add your first product above.</p>
      ) : (
        <section className="panel">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Stock</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <span className="prod-cell">
                        {p.image_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={p.image_url} alt="" className="thumb" />
                        ) : (
                          <span className="thumb thumb-ph" aria-hidden="true">
                            {p.name.charAt(0).toUpperCase()}
                          </span>
                        )}
                        <span>
                          <strong>{p.name}</strong>
                        </span>
                      </span>
                    </td>
                    <td>{p.category}</td>
                    <td>
                      {taka(p.price)} / {p.unit}
                    </td>
                    <td className={p.stock <= 10 ? "low" : ""}>{p.stock}</td>
                    <td>
                      {confirmDelete === p.id ? (
                        <>
                          <button
                            className="btn danger small"
                            type="button"
                            disabled={deletingId === p.id}
                            onClick={() => onDelete(p.id)}
                          >
                            Confirm delete
                          </button>{" "}
                          <button
                            className="btn ghost small"
                            type="button"
                            onClick={() => setConfirmDelete(null)}
                          >
                            Keep it
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            className="btn ghost small"
                            type="button"
                            onClick={() => openEdit(p)}
                          >
                            Edit
                          </button>{" "}
                          <button
                            className="btn danger small"
                            type="button"
                            onClick={() => setConfirmDelete(p.id)}
                          >
                            Delete
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  );
}
