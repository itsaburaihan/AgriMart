"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import SiteHeader from "@/components/SiteHeader";
import ShopGrid from "@/components/ShopGrid";
import { addToCart, ApiError, Product } from "@/lib/api";
import { getSession } from "@/lib/auth";

// Public storefront: anyone can browse. Add to cart needs a login.
export default function Home() {
  const router = useRouter();
  const [addingId, setAddingId] = useState<number | null>(null);
  const [notice, setNotice] = useState("");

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
      setNotice(`${product.name} added to your cart.`);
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
          <p style={{ marginTop: "1.25rem" }}>
            <Link href="/register" className="btn inline" style={{ textDecoration: "none", display: "inline-block" }}>
              Create an account to order
            </Link>
          </p>
        </section>

        {notice && (
          <p className="alert ok" role="status">
            {notice}
          </p>
        )}

        <ShopGrid onAdd={handleAdd} addingId={addingId} />
      </main>
    </>
  );
}
