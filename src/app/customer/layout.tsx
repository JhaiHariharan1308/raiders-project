import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth/session";
import { getAgencyService } from "@/lib/services";
import { CustomerShell } from "@/components/customer/customer-shell";

export const dynamic = "force-dynamic";

export default async function CustomerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getCurrentSession();
  if (!session) {
    redirect("/login?redirect=/customer");
  }
  if (session.role !== "CUSTOMER" && session.role !== "ADMIN") {
    redirect(session.role === "DRIVER" ? "/driver" : "/login");
  }

  const service = getAgencyService();
  const notifications = await service.getNotifications(session);
  const unread = notifications.filter((n) => !n.read).length;

  return (
    <CustomerShell user={session} unreadNotifications={unread}>
      {children}
    </CustomerShell>
  );
}
