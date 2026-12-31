"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import {
  ApiError,
  Cart,
  clearCart,
  createOrder,
  getCart,
  getMe,
  taka,
} from "@/lib/api";
import { showToast } from "@/lib/toast";

// Checkout: order summary + delivery details, Cash on Delivery only.
export default function CheckoutPage() {
  const router = useRouter();
  const [cart, setCart] = useState<Cart | null>(null);
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [placing, setPlacing] = useState(false);

  useEffect(() => {
    Promise.all([getCart(), getMe()])
      .then(([c, u]) => {
        setCart(c);
        setName(u.name ?? "");
        setAddress(u.address ?? "");
        setPhone(u.phone ?? "");
      })
      .catch((err) =>
        setError(err instanceof ApiError ? err.message : "Could not load checkout.")
      )
      .finally(() => setLoading(false));
  }, []);

  async function placeOrder(e: FormEvent) {
    e.preventDefault();
    setFormError("");
    if (name.trim().length < 2) return setFormError("Enter your full name.");
    if (!address.trim()) return setFormError("Enter your delivery address.");
    if (!phone.trim()) return setFormError("Enter your phone number.");

    setPlacing(true);
    try {
      const order = await createOrder({
        customer_name: name.trim(),
        address: address.trim(),
        phone: phone.trim(),
        payment_method: "cod",
      });
      await clearCart();
      window.dispatchEvent(new Event("agrimart:cart"));
      showToast(`Order #${order.id} placed successfully!`);
      sessionStorage.setItem("agrimart:orderPlaced", String(order.id));
      router.push("/orders");
    } catch (err) {
      setFormError(
        err instanceof ApiError ? err.message : "Could not place the order."
      );
    } finally {
      setPlacing(false);
    }
  }

  if (loading) return <p className="empty">Loading checkout...</p>;
  if (error) return <p className="alert bad" role="alert">{error}</p>;
  if (!cart || cart.items.length === 0) {
    return (
      <>
        <div className="page-head">
          <div>
            <h1>Checkout</h1>
            <p>Your cart is empty.</p>
          </div>
        </div>
        <p className="empty">
          <Link href="/products">Browse products</Link> to add something first.
        </p>
      </>
    );
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Checkout</h1>
          <p>Review your order and confirm delivery details.</p>
        </div>
      </div>

      <section className="panel" aria-label="Order summary">
        <h2>Order summary</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Item</th>
                <th>Qty</th>
                <th>Price</th>
                <th>Subtotal</th>
              </tr>
            </thead>
            <tbody>
              {cart.items.map((item) => (
                <tr key={item.id}>
                  <td>{item.name}</td>
                  <td>{item.quantity}</td>
                  <td>{taka(item.price)}</td>
                  <td>{taka(item.subtotal)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="cart-total">
          <span>Total</span>
          <span>{taka(cart.total)}</span>
        </div>
      </section>

      <section className="panel">
        <h2>Delivery details</h2>
        {formError && <p className="alert bad" role="alert">{formError}</p>}
        <form onSubmit={placeOrder} noValidate>
          <div className="field">
            <label htmlFor="co-name">Full name</label>
            <input
              id="co-name"
              type="text"
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="co-address">Delivery address</label>
            <textarea
              id="co-address"
              rows={2}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="co-phone">Phone</label>
            <input
              id="co-phone"
              type="tel"
              autoComplete="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>
          <p>
            <strong>Payment method:</strong> Cash on Delivery — pay when your
            order arrives. No online payment needed.
          </p>
          <button className="btn" type="submit" disabled={placing}>
            {placing ? "Placing order..." : `Place order — ${taka(cart.total)}`}
          </button>
        </form>
      </section>
    </>
  );
}
