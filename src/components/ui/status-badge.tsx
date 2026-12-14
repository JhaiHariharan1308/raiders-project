import { Badge } from "./badge";
import { getBookingStatusMeta } from "@/lib/domain/booking-lifecycle";
import {
  BookingStatus,
  DriverAvailabilityStatus,
  DriverRegistrationStatus,
  PaymentStatus,
  SupportTicketStatus,
} from "@/lib/domain/types";

export function BookingStatusBadge({ status }: { status: BookingStatus }) {
  const meta = getBookingStatusMeta(status);
  return <Badge tone={meta.tone}>{meta.label}</Badge>;
}

export function DriverRegStatusBadge({
  status,
}: {
  status: DriverRegistrationStatus;
}) {
  const toneMap: Record<
    DriverRegistrationStatus,
    "neutral" | "info" | "warning" | "success" | "danger"
  > = {
    REGISTERED: "info",
    PROFILE_INCOMPLETE: "warning",
    DOCUMENTS_PENDING: "warning",
    UNDER_REVIEW: "warning",
    APPROVED: "success",
    REJECTED: "danger",
    SUSPENDED: "danger",
    INACTIVE: "neutral",
  };
  return <Badge tone={toneMap[status]}>{status.replace(/_/g, " ")}</Badge>;
}

export function DriverAvailabilityBadge({
  status,
}: {
  status: DriverAvailabilityStatus;
}) {
  const toneMap: Record<
    DriverAvailabilityStatus,
    "neutral" | "info" | "warning" | "success" | "danger"
  > = {
    OFFLINE: "neutral",
    AVAILABLE: "success",
    RESERVED: "warning",
    ASSIGNED: "info",
    ON_TRIP: "info",
    SUSPENDED: "danger",
  };
  return <Badge tone={toneMap[status]}>{status.replace(/_/g, " ")}</Badge>;
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  const toneMap: Record<
    PaymentStatus,
    "neutral" | "info" | "warning" | "success" | "danger"
  > = {
    UNPAID: "neutral",
    PENDING: "warning",
    PAID: "success",
    FAILED: "danger",
    PARTIALLY_PAID: "info",
    REFUNDED: "neutral",
  };
  return <Badge tone={toneMap[status]}>{status.replace(/_/g, " ")}</Badge>;
}

export function TicketStatusBadge({ status }: { status: SupportTicketStatus }) {
  const toneMap: Record<
    SupportTicketStatus,
    "neutral" | "info" | "warning" | "success" | "danger"
  > = {
    OPEN: "warning",
    IN_PROGRESS: "info",
    WAITING_FOR_CUSTOMER: "warning",
    RESOLVED: "success",
    CLOSED: "neutral",
  };
  return <Badge tone={toneMap[status]}>{status.replace(/_/g, " ")}</Badge>;
}
