"use client";

import { useState } from "react";
import ShopGrid from "@/components/ShopGrid";
import { addToCart, ApiError, Product } from "@/lib/api";
import { showToast } from "@/lib/toast";

// Customer browse page: same real product grid as the storefront.
export default function BrowseProductsPage() {
  const [addingId, setAddingId] = useState<number | null>(null);
  const [notice, setNotice] = useState("");
  const [noticeBad, setNoticeBad] = useState(false);

  async function handleAdd(product: Product) {
    setAddingId(product.id);
    setNotice("");
    try {
      await addToCart(product.id, 1);
      window.dispatchEvent(new Event("agrimart:cart"));
      setNoticeBad(false);
      showToast(`${product.name} added to your cart.`);
    } catch (err) {
      setNoticeBad(true);
      setNotice(err instanceof ApiError ? err.message : "Could not add to cart.");
    } finally {
      setAddingId(null);
    }
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Products</h1>
          <p>Browse everything AgriMart sells, fresh from the farm.</p>
        </div>
      </div>
      {notice && (
        <p className={`alert ${noticeBad ? "bad" : "ok"}`} role="status">
          {notice}
        </p>
      )}
      <ShopGrid onAdd={handleAdd} addingId={addingId} />
    </>
  );
}
