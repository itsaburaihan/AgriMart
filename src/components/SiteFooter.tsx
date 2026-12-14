import Link from "next/link";
import { CATEGORIES } from "@/lib/api";

// Footer for the customer side of the shop (not shown in the seller panel).
export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="foot-grid">
        <div>
          <p className="foot-logo">AgriMart</p>
          <p className="foot-text">
            Grain, produce and farm supplies, sold directly by one trusted
            seller. Fresh stock, fair prices, delivered to your door.
          </p>
        </div>

        <nav aria-label="Quick links">
          <h3>Quick links</h3>
          <ul>
            <li>
              <Link href="/">Home</Link>
            </li>
            <li>
              <Link href="/products">Products</Link>
            </li>
            <li>
              <Link href="/cart">My cart</Link>
            </li>
            <li>
              <Link href="/orders">My orders</Link>
            </li>
            <li>
              <Link href="/profile">My profile</Link>
            </li>
          </ul>
        </nav>

        <nav aria-label="Categories">
          <h3>Categories</h3>
          <ul>
            {CATEGORIES.map((c) => (
              <li key={c}>
                <Link href="/products">{c}</Link>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <h3>Good to know</h3>
          <ul className="foot-info">
            <li>
              <strong>Seller:</strong> Abu Rayhan, single trusted
              farmer-seller
            </li>
            <li>
              <strong>Payment:</strong> Cash on Delivery — pay when you
              receive your order
            </li>
            <li>
              <strong>Delivery:</strong> To the address saved in your profile
            </li>
            <li>
              <strong>Quality:</strong> Checked before packing, every order
            </li>
          </ul>
        </div>
      </div>

      <div className="foot-bottom">
        <span>© {new Date().getFullYear()} AgriMart. All rights reserved.</span>
        <span>Fresh from the farm, fair for everyone.</span>
      </div>
    </footer>
  );
}
