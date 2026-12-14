import { ReactNode } from "react";
import RequireAuth from "@/components/RequireAuth";
import SiteHeader from "@/components/SiteHeader";

// Seller pages: seller login required, customers are sent to their dashboard.
export default function SellerLayout({ children }: { children: ReactNode }) {
  return (
    <RequireAuth roles={["admin"]} wrongRoleTo="/dashboard">
      <SiteHeader variant="seller" />
      <main className="wrap">{children}</main>
    </RequireAuth>
  );
}
