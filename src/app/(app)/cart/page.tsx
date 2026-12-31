"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ApiError,
  Cart,
  clearCart,
  getCart,
  removeCartItem,
  taka,
  updateCartItem,
} from "@/lib/api";
import { showToast } from "@/lib/toast";

export default function CartPage() {
  const router = useRouter();
  const [cart, setCart] = useState<Cart | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<number | null>(null);

  function refresh() {
    return getCart()
      .then((c) => {
        setCart(c);
        window.dispatchEvent(new Event("agrimart:cart"));
      })
      .catch((err) =>
        setError(err instanceof ApiError ? err.message : "Could not load your cart.")
      )
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    refresh();
  }, []);

  async function changeQty(itemId: number, qty: number) {
    setBusyId(itemId);
    try {
      // The update endpoint returns just the changed item, not the whole
      // cart, so reload the cart to get fresh items and total.
      await updateCartItem(itemId, qty);
      await refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not update the cart.");
    } finally {
      setBusyId(null);
    }
  }

  async function remove(itemId: number) {
    const name = cart?.items.find((i) => i.id === itemId)?.name;
    setBusyId(itemId);
    try {
      await removeCartItem(itemId);
      await refresh();
      showToast(name ? `${name} removed from your cart.` : "Item removed from your cart.");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not remove the item.");
    } finally {
      setBusyId(null);
    }
  }

  async function clear() {
    if (!window.confirm("Remove everything from your cart?")) return;
    try {
      await clearCart();
      setCart({ items: [], total: 0 });
      window.dispatchEvent(new Event("agrimart:cart"));
      showToast("Cart cleared.");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not clear the cart.");
    }
  }

  if (loading) return <p className="empty">Loading your cart...</p>;
  if (error) return <p className="alert bad" role="alert">{error}</p>;
  if (!cart || cart.items.length === 0) {
    return (
      <>
        <div className="page-head">
          <div>
            <h1>My cart</h1>
            <p>Your cart is empty.</p>
          </div>
        </div>
        <p className="empty">
          <Link href="/products">Browse products</Link> to add something.
        </p>
      </>
    );
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>My cart</h1>
          <p>{cart.items.length} item{cart.items.length === 1 ? "" : "s"} in your cart.</p>
        </div>
      </div>

      <section className="panel cart-panel">
        {cart.items.map((item) => (
          <div className="cart-row" key={item.id}>
            {item.image_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={item.image_url} alt={item.name} />
            ) : (
              <div className="img-ph" aria-hidden="true">
                {item.name.charAt(0).toUpperCase()}
              </div>
            )}
            <div className="info">
              <strong>{item.name}</strong>
              <span>{taka(item.price)} each</span>
              {item.quantity >= item.stock ? (
                <span className="stock-note full">
                  All {item.stock} in stock are in your cart
                </span>
              ) : (
                <span className="stock-note">{item.stock} in stock</span>
              )}
            </div>
            <div className="line-total">{taka(item.subtotal)}</div>
            <div className="qty" aria-label={`Quantity of ${item.name}`}>
              <button
                type="button"
                aria-label={`Decrease quantity of ${item.name}`}
                disabled={busyId === item.id}
                onClick={() => changeQty(item.id, item.quantity - 1)}
              >
                −
              </button>
              <strong aria-live="polite">{item.quantity}</strong>
              <button
                type="button"
                aria-label={`Increase quantity of ${item.name}`}
                title={
                  item.quantity >= item.stock
                    ? "All available stock is already in your cart"
                    : undefined
                }
                disabled={busyId === item.id || item.quantity >= item.stock}
                onClick={() => changeQty(item.id, item.quantity + 1)}
              >
                +
              </button>
            </div>
            <button
              className="btn ghost small"
              type="button"
              disabled={busyId === item.id}
              onClick={() => remove(item.id)}
            >
              Remove
            </button>
          </div>
        ))}
        <div className="cart-summary">
          <div className="cart-summary-row">
            <span>
              Subtotal ({cart.items.reduce((n, i) => n + i.quantity, 0)} items)
            </span>
            <span>{taka(cart.total)}</span>
          </div>
          <div className="cart-summary-row">
            <span>Delivery</span>
            <span>Cash on delivery</span>
          </div>
          <div className="cart-total">
            <span>Total</span>
            <span>{taka(cart.total)}</span>
          </div>
        </div>
        <div className="cart-actions">
          <button className="btn inline" type="button" onClick={() => router.push("/checkout")}>
            Checkout
          </button>
          <button className="btn ghost inline" type="button" onClick={clear}>
            Clear cart
          </button>
        </div>
      </section>
    </>
  );
}
