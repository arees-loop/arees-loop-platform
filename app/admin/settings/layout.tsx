import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/session";

/** Server-side gate for every /admin/settings page, including payment credentials.
 * Client-side navigation visibility is not an authorization boundary.
 */
export const dynamic = "force-dynamic";
export default async function AdminSettingsLayout({ children }: { children: ReactNode }) {
  const session = await getCurrentSession();
  if (!session?.user) redirect("/admin/login");
  if (session.user.role !== "SUPER_ADMIN") redirect("/admin/dashboard");
  return <>{children}</>;
}
