"use client";

import { useEffect, useState } from "react";
import { ApiError, CATEGORIES, getProducts, Product } from "@/lib/api";
import ProductCard from "@/components/ProductCard";

type Props = {
  onAdd?: (product: Product) => void;
  addingId?: number | null;
};

/** Search + category filter + product grid, loaded from GET /products. */
export default function ShopGrid({ onAdd, addingId }: Props) {
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    getProducts({
      search: search || undefined,
      category: category === "All" ? undefined : category,
    })
      .then((list) => {
        if (!cancelled) setProducts(list.filter((p) => p.is_active));
      })
      .catch((err) => {
        if (!cancelled)
          setError(err instanceof ApiError ? err.message : "Could not load products.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [search, category]);

  return (
    <>
      <div className="toolbar">
        <input
          type="search"
          placeholder="Search products"
          aria-label="Search products"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          aria-label="Filter by category"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          <option>All</option>
          {CATEGORIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </div>

      {error && (
        <p className="alert bad" role="alert">
          {error}
        </p>
      )}
      {loading ? (
        <p className="empty">Loading products...</p>
      ) : products.length === 0 ? (
        <p className="empty">No products found. Try a different search or category.</p>
      ) : (
        <div className="grid">
          {products.map((p) => (
            <ProductCard
              key={p.id}
              product={p}
              onAdd={onAdd}
              adding={addingId === p.id}
            />
          ))}
        </div>
      )}
    </>
  );
}
