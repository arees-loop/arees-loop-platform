import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/session";

/** Server-side access boundary for every admin route except login and invitations. */
export const dynamic = "force-dynamic";

export default async function SecureAdminLayout({ children }: { children: ReactNode }) {
  const session = await getCurrentSession();
  if (!session?.user || !["ADMIN", "SUPER_ADMIN"].includes(session.user.role)) {
    redirect("/admin/login");
  }
  return children;
}
