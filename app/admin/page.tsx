import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function AdminIndexPage() {
  const session = await getCurrentSession();
  if (!session?.user || !["ADMIN", "SUPER_ADMIN"].includes(session.user.role)) {
    redirect("/admin/login");
  }
  redirect("/admin/dashboard");
}
