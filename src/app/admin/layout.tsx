import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth/session";
import { getAgencyService } from "@/lib/services";
import { AdminShell } from "@/components/admin/admin-shell";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getCurrentSession();
  if (!session) {
    redirect("/login?redirect=/admin");
  }
  if (session.role !== "ADMIN") {
    redirect(session.role === "DRIVER" ? "/driver" : "/customer");
  }

  const service = getAgencyService();
  const notifications = await service.getNotifications(session);
  const unread = notifications.filter((n) => !n.read).length;

  return (
    <AdminShell user={session} unreadNotifications={unread}>
      {children}
    </AdminShell>
  );
}
