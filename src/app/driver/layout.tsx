import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth/session";
import { getAgencyService } from "@/lib/services";
import { DriverShell } from "@/components/driver/driver-shell";

export const dynamic = "force-dynamic";

export default async function DriverLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getCurrentSession();

  // /driver/register is publicly accessible when unauthenticated
  if (!session) {
    return <>{children}</>;
  }

  if (session.role === "CUSTOMER") {
    redirect("/customer");
  }

  const service = getAgencyService();
  const notifications = await service.getNotifications(session);
  const unread = notifications.filter((n) => !n.read).length;

  return (
    <DriverShell user={session} unreadNotifications={unread}>
      {children}
    </DriverShell>
  );
}
