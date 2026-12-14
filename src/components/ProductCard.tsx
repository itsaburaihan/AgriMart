"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Product, taka } from "@/lib/api";
import { getSession } from "@/lib/auth";

type Props = {
  product: Product;
  onAdd?: (product: Product) => void;
  adding?: boolean;
};

export default function ProductCard({ product, onAdd, adding }: Props) {
  const out = product.stock <= 0;
  const low = product.stock > 0 && product.stock <= 10;
  const href = `/products/${product.id}`;
  // The seller does not buy from their own shop: no Add to cart for them.
  const [isSeller, setIsSeller] = useState(false);
  useEffect(() => {
    const s = getSession();
    setIsSeller(!!s && s.role === "admin");
  }, []);
  return (
    <article className="card">
      <Link href={href} className="card-link" aria-label={`View ${product.name}`}>
        {product.image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={product.image_url} alt={product.name} loading="lazy" />
        ) : (
          <div className="img-ph" aria-hidden="true">
            {product.name.charAt(0).toUpperCase()}
          </div>
        )}
      </Link>
      <div className="body">
        <h3>
          <Link href={href} className="card-title">
            {product.name}
          </Link>
        </h3>
        <p className="cat">{product.category}</p>
        {product.description && <p className="desc">{product.description}</p>}
        <p className="price">
          {taka(product.price)} <small>/ {product.unit}</small>
        </p>
        <p className={`stock ${low ? "low" : ""}`}>
          {out ? "Out of stock" : low ? `Only ${product.stock} left` : `${product.stock} in stock`}
        </p>
        {onAdd && !isSeller && (
          <button
            className="btn"
            type="button"
            disabled={out || adding}
            onClick={() => onAdd(product)}
          >
            {out ? "Out of stock" : adding ? "Adding..." : "Add to cart"}
          </button>
        )}
      </div>
    </article>
  );
}
