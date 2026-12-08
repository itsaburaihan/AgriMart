"use client";

import { useRouter } from "next/navigation";
import { ReactNode, useEffect, useState } from "react";
import { getSession, Role } from "@/lib/auth";

type Props = {
  /** Which roles may see this page. Defaults to any logged-in user. */
  roles?: Role[];
  /** Where to send a logged-in user with the wrong role. */
  wrongRoleTo?: string;
  children: ReactNode;
};

/** Client-side route guard: no session -> /login, wrong role -> wrongRoleTo. */
export default function RequireAuth({ roles, wrongRoleTo, children }: Props) {
  const router = useRouter();
  const [ok, setOk] = useState(false);

  useEffect(() => {
    const s = getSession();
    if (!s) {
      router.replace("/login");
      return;
    }
    if (roles && !roles.includes(s.role)) {
      router.replace(wrongRoleTo ?? "/dashboard");
      return;
    }
    setOk(true);
  }, [router, roles, wrongRoleTo]);

  if (!ok) return null;
  return <>{children}</>;
}
