"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/SiteHeader";
import ShopGrid from "@/components/ShopGrid";
import { addToCart, ApiError, Product } from "@/lib/api";
import { showToast } from "@/lib/toast";
import { getSession, Role } from "@/lib/auth";

// Public storefront: anyone can browse. Add to cart needs a login.
export default function Home() {
  const router = useRouter();
  const [addingId, setAddingId] = useState<number | null>(null);
  const [notice, setNotice] = useState("");
  const [role, setRole] = useState<Role | null>(null);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    const s = getSession();
    // The seller never sees the customer storefront home: send them
    // straight to their own panel.
    if (s && s.role === "admin") {
      router.replace("/seller");
      return;
    }
    setRole(s ? s.role : null);
    setChecked(true);
  }, [router]);

  async function handleAdd(product: Product) {
    if (!getSession()) {
      router.push("/login");
      return;
    }
    setAddingId(product.id);
    setNotice("");
    try {
      await addToCart(product.id, 1);
      window.dispatchEvent(new Event("agrimart:cart"));
      showToast(`${product.name} added to your cart.`);
    } catch (err) {
      setNotice(err instanceof ApiError ? err.message : "Could not add to cart.");
    } finally {
      setAddingId(null);
    }
  }

  return (
    <>
      <SiteHeader />
      <main className="wrap">
        <section className="hero">
          <div className="sun" aria-hidden="true" />
          <h1>AgriMart</h1>
          <p>
            Grain, produce and farm supplies, sold directly by one trusted
            seller. Fresh stock, fair prices, delivered to your door.
          </p>
          {checked && (
            <p className="hero-cta">
              {role === "customer" ? (
                <>
                  <Link href="/products" className="btn inline hero-btn">
                    Shop now
                  </Link>
                  <Link href="/orders" className="btn ghost inline hero-btn">
                    My orders
                  </Link>
                </>
              ) : role === "admin" ? (
                <Link href="/seller" className="btn inline hero-btn">
                  Go to seller dashboard
                </Link>
              ) : (
                <>
                  <Link href="/register" className="btn inline hero-btn">
                    Create an account to order
                  </Link>
                  <Link href="/login" className="btn ghost inline hero-btn">
                    Log in
                  </Link>
                </>
              )}
            </p>
          )}
        </section>

        {notice && (
          <p className="alert ok" role="status">
            {notice}
          </p>
        )}

        <ShopGrid onAdd={handleAdd} addingId={addingId} />
      </main>
      <SiteFooter />
    </>
  );
}
