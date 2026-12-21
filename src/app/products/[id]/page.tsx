"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import ProductCard from "@/components/ProductCard";
import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/SiteHeader";
import {
  addToCart,
  ApiError,
  getProduct,
  getProducts,
  Product,
  taka,
} from "@/lib/api";
import { showToast } from "@/lib/toast";
import { getSession } from "@/lib/auth";

// Public product detail page: anyone can view. Add to cart needs a login.
function ProductDetail() {
  const params = useParams();
  const router = useRouter();
  const id = Number(params.id);

  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [error, setError] = useState("");
  const [qty, setQty] = useState(1);
  const [adding, setAdding] = useState(false);
  const [notice, setNotice] = useState("");
  // The seller does not buy from their own shop.
  const [isSeller, setIsSeller] = useState(false);

  useEffect(() => {
    const s = getSession();
    setIsSeller(!!s && s.role === "admin");
  }, []);

  useEffect(() => {
    if (!Number.isFinite(id)) {
      setError("Product not found.");
      return;
    }
    setQty(1);
    setNotice("");
    getProduct(id)
      .then((p) => {
        setProduct(p);
        return getProducts({ category: p.category });
      })
      .then((list) => setRelated(list.filter((p) => p.id !== id).slice(0, 4)))
      .catch((err) =>
        setError(err instanceof ApiError ? err.message : "Could not load this product.")
      );
  }, [id]);

  async function add(thenGoToCheckout: boolean) {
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
      if (thenGoToCheckout) {
        router.push("/checkout");
        return;
      }
      showToast(`${product.name} added to your cart.`);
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
          <Link href="/">Home</Link>
          {product && (
            <>
              {" / "}
              <Link href="/products">{product.category}</Link>
              {" / "}
              <span>{product.name}</span>
            </>
          )}
        </p>

        {error && (
          <p className="alert bad" role="alert">
            {error}
          </p>
        )}
        {!product && !error && <p className="empty">Loading product...</p>}

        {product && (
          <>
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
                {low && <span className="detail-flag">Only {product.stock} left</span>}
                {out && <span className="detail-flag out">Out of stock</span>}
              </div>
              <div className="detail-body">
                <p className="cat">{product.category}</p>
                <h1>{product.name}</h1>
                {product.description && <p className="desc">{product.description}</p>}
                <p className="price big">
                  {taka(product.price)} <small>/ {product.unit}</small>
                </p>
                <p className={`stock-badge ${out ? "out" : low ? "low" : "ok"}`}>
                  {out
                    ? "Out of stock"
                    : low
                      ? `Low stock — only ${product.stock} ${product.unit} left`
                      : `In stock (${product.stock} ${product.unit} available)`}
                </p>

                {notice && (
                  <p className="alert ok" role="status">
                    {notice}{" "}
                    <Link href="/cart">View cart</Link>
                  </p>
                )}

                {isSeller ? (
                  <p className="detail-actions">
                    <Link href="/seller/products" className="btn inline">
                      Manage this product
                    </Link>
                  </p>
                ) : (
                <div className="detail-actions">
                  <div className="qty-stepper" aria-label="Quantity">
                    <button
                      type="button"
                      onClick={() => setQty((q) => Math.max(1, q - 1))}
                      disabled={out || qty <= 1}
                      aria-label="Decrease quantity"
                    >
                      −
                    </button>
                    <input
                      type="number"
                      min={1}
                      max={product.stock}
                      value={qty}
                      onChange={(e) =>
                        setQty(
                          Math.max(1, Math.min(product.stock, Number(e.target.value) || 1))
                        )
                      }
                      disabled={out}
                      aria-label="Quantity"
                    />
                    <button
                      type="button"
                      onClick={() => setQty((q) => Math.min(product.stock, q + 1))}
                      disabled={out || qty >= product.stock}
                      aria-label="Increase quantity"
                    >
                      +
                    </button>
                  </div>
                  <button
                    className="btn ghost"
                    type="button"
                    disabled={out || adding}
                    onClick={() => add(false)}
                  >
                    {adding ? "Adding..." : "Add to cart"}
                  </button>
                  <button
                    className="btn"
                    type="button"
                    disabled={out || adding}
                    onClick={() => add(true)}
                  >
                    Buy now
                  </button>
                </div>
                )}
                {!isSeller && !out && (
                  <p className="detail-total">
                    Total for {qty} {product.unit}: <strong>{taka(product.price * qty)}</strong>
                  </p>
                )}

                <ul className="detail-info">
                  <li>
                    <strong>Seller:</strong> Abu Rayhan (single trusted farmer-seller)
                  </li>
                  <li>
                    <strong>Payment:</strong> Cash on Delivery — pay when you receive
                  </li>
                  <li>
                    <strong>Delivery:</strong> Home delivery to your address after order
                    confirmation
                  </li>
                  <li>
                    <strong>Quality:</strong> Checked and packed by the seller before dispatch
                  </li>
                </ul>
              </div>
            </section>

            {related.length > 0 && (
              <section className="related">
                <h2>You may also like</h2>
                <div className="grid">
                  {related.map((p) => (
                    <ProductCard key={p.id} product={p} />
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </main>
      <SiteFooter />
    </>
  );
}

export default function ProductDetailPage() {
  return (
    <Suspense fallback={<p className="empty">Loading product...</p>}>
      <ProductDetail />
    </Suspense>
  );
}
