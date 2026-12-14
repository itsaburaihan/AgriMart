"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import SiteHeader from "@/components/SiteHeader";
import { addToCart, ApiError, getProduct, Product, taka } from "@/lib/api";
import { getSession } from "@/lib/auth";

// Public product detail page: anyone can view. Add to cart needs a login.
export default function ProductDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = Number(params.id);

  const [product, setProduct] = useState<Product | null>(null);
  const [error, setError] = useState("");
  const [qty, setQty] = useState(1);
  const [adding, setAdding] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!Number.isFinite(id)) {
      setError("Product not found.");
      return;
    }
    getProduct(id)
      .then(setProduct)
      .catch((err) =>
        setError(err instanceof ApiError ? err.message : "Could not load this product.")
      );
  }, [id]);

  async function handleAdd() {
    if (!product) return;
    if (!getSession()) {
      router.push("/login");
      return;
    }
    setAdding(true);
    setNotice("");
    try {
      await addToCart(product.id, qty);
      window.dispatchEvent(new Event("agrimart:cart"));
      setNotice(`${product.name} added to your cart.`);
    } catch (err) {
      setNotice(err instanceof ApiError ? err.message : "Could not add to cart.");
    } finally {
      setAdding(false);
    }
  }

  const out = product !== null && product.stock <= 0;
  const low = product !== null && product.stock > 0 && product.stock <= 10;

  return (
    <>
      <SiteHeader />
      <main className="wrap">
        <p className="crumb">
          <Link href="/">← Back to shop</Link>
        </p>

        {error && (
          <p className="alert bad" role="alert">
            {error}
          </p>
        )}
        {!product && !error && <p>Loading product...</p>}

        {product && (
          <section className="detail">
            <div className="detail-img">
              {product.image_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={product.image_url} alt={product.name} />
              ) : (
                <div className="img-ph" aria-hidden="true">
                  {product.name.charAt(0).toUpperCase()}
                </div>
              )}
            </div>
            <div className="detail-body">
              <p className="cat">{product.category}</p>
              <h1>{product.name}</h1>
              {product.description && <p className="desc">{product.description}</p>}
              <p className="price big">
                {taka(product.price)} <small>/ {product.unit}</small>
              </p>
              <p className={`stock ${low ? "low" : ""}`}>
                {out
                  ? "Out of stock"
                  : low
                    ? `Only ${product.stock} left`
                    : `${product.stock} in stock`}
              </p>

              {notice && (
                <p className="alert ok" role="status">
                  {notice}
                </p>
              )}

              <div className="detail-actions">
                <label className="qty">
                  Qty
                  <input
                    type="number"
                    min={1}
                    max={product.stock}
                    value={qty}
                    onChange={(e) =>
                      setQty(Math.max(1, Math.min(product.stock, Number(e.target.value) || 1)))
                    }
                    disabled={out}
                  />
                </label>
                <button
                  className="btn"
                  type="button"
                  disabled={out || adding}
                  onClick={handleAdd}
                >
                  {out ? "Out of stock" : adding ? "Adding..." : "Add to cart"}
                </button>
              </div>
              <p className="detail-note">
                Sold directly by the farmer. Cash on Delivery available.
              </p>
            </div>
          </section>
        )}
      </main>
    </>
  );
}
