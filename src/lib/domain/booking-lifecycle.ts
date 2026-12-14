import { BookingStatus, UserRole } from "./types";

export const ALL_BOOKING_STATUSES: BookingStatus[] = [
  "DRAFT",
  "PENDING_VERIFICATION",
  "BOOKING_RECEIVED",
  "PENDING_ASSIGNMENT",
  "DRIVER_ASSIGNED",
  "DRIVER_ACCEPTED",
  "DRIVER_EN_ROUTE",
  "DRIVER_ARRIVED",
  "TRIP_STARTED",
  "TRIP_IN_PROGRESS",
  "TRIP_COMPLETED",
  "PAYMENT_PENDING",
  "PAYMENT_COMPLETED",
  "CANCELLED_BY_CUSTOMER",
  "CANCELLED_BY_DRIVER",
  "CANCELLED_BY_ADMIN",
  "NO_DRIVER_AVAILABLE",
];

export const VALID_BOOKING_TRANSITIONS: Record<BookingStatus, BookingStatus[]> = {
  DRAFT: ["PENDING_VERIFICATION", "BOOKING_RECEIVED", "CANCELLED_BY_CUSTOMER"],
  PENDING_VERIFICATION: [
    "BOOKING_RECEIVED",
    "PENDING_ASSIGNMENT",
    "CANCELLED_BY_CUSTOMER",
    "CANCELLED_BY_ADMIN",
  ],
  BOOKING_RECEIVED: [
    "PENDING_ASSIGNMENT",
    "DRIVER_ASSIGNED",
    "CANCELLED_BY_CUSTOMER",
    "CANCELLED_BY_ADMIN",
    "NO_DRIVER_AVAILABLE",
  ],
  PENDING_ASSIGNMENT: [
    "DRIVER_ASSIGNED",
    "CANCELLED_BY_CUSTOMER",
    "CANCELLED_BY_ADMIN",
    "NO_DRIVER_AVAILABLE",
  ],
  DRIVER_ASSIGNED: [
    "DRIVER_ACCEPTED",
    "PENDING_ASSIGNMENT", // driver rejected or reassigned
    "CANCELLED_BY_CUSTOMER",
    "CANCELLED_BY_DRIVER",
    "CANCELLED_BY_ADMIN",
  ],
  DRIVER_ACCEPTED: [
    "DRIVER_EN_ROUTE",
    "PENDING_ASSIGNMENT", // reassigned or driver cancelled before dispatch
    "CANCELLED_BY_CUSTOMER",
    "CANCELLED_BY_DRIVER",
    "CANCELLED_BY_ADMIN",
  ],
  DRIVER_EN_ROUTE: [
    "DRIVER_ARRIVED",
    "CANCELLED_BY_CUSTOMER",
    "CANCELLED_BY_DRIVER",
    "CANCELLED_BY_ADMIN",
  ],
  DRIVER_ARRIVED: [
    "TRIP_STARTED",
    "CANCELLED_BY_CUSTOMER",
    "CANCELLED_BY_DRIVER",
    "CANCELLED_BY_ADMIN",
  ],
  TRIP_STARTED: ["TRIP_IN_PROGRESS", "TRIP_COMPLETED", "CANCELLED_BY_ADMIN"],
  TRIP_IN_PROGRESS: ["TRIP_COMPLETED", "CANCELLED_BY_ADMIN"],
  TRIP_COMPLETED: ["PAYMENT_PENDING", "PAYMENT_COMPLETED"],
  PAYMENT_PENDING: ["PAYMENT_COMPLETED", "CANCELLED_BY_ADMIN"],
  PAYMENT_COMPLETED: [],
  CANCELLED_BY_CUSTOMER: [],
  CANCELLED_BY_DRIVER: ["PENDING_ASSIGNMENT"], // returns to dispatch queue
  CANCELLED_BY_ADMIN: [],
  NO_DRIVER_AVAILABLE: ["PENDING_ASSIGNMENT", "CANCELLED_BY_ADMIN"],
};

export const TERMINAL_BOOKING_STATUSES: BookingStatus[] = [
  "PAYMENT_COMPLETED",
  "CANCELLED_BY_CUSTOMER",
  "CANCELLED_BY_ADMIN",
];

export const CANCELLABLE_BY_CUSTOMER_STATUSES: BookingStatus[] = [
  "DRAFT",
  "PENDING_VERIFICATION",
  "BOOKING_RECEIVED",
  "PENDING_ASSIGNMENT",
  "DRIVER_ASSIGNED",
  "DRIVER_ACCEPTED",
  "DRIVER_EN_ROUTE",
  "DRIVER_ARRIVED",
];

export function canTransitionBookingStatus(
  from: BookingStatus,
  to: BookingStatus,
  actorRole: UserRole | "SYSTEM"
): { allowed: boolean; reason?: string } {
  if (from === to) {
    return { allowed: false, reason: `Booking is already in ${from} status.` };
  }

  const allowedTargets = VALID_BOOKING_TRANSITIONS[from] ?? [];
  if (!allowedTargets.includes(to)) {
    return {
      allowed: false,
      reason: `Invalid status transition from ${from} to ${to}.`,
    };
  }

  // Enforce role permissions on specific transitions
  if (actorRole === "CUSTOMER") {
    if (to !== "CANCELLED_BY_CUSTOMER" && to !== "BOOKING_RECEIVED") {
      return {
        allowed: false,
        reason: "Customers can only submit or cancel their own bookings.",
      };
    }
  }

  if (actorRole === "DRIVER") {
    const driverAllowedTargets: BookingStatus[] = [
      "DRIVER_ACCEPTED",
      "PENDING_ASSIGNMENT",
      "DRIVER_EN_ROUTE",
      "DRIVER_ARRIVED",
      "TRIP_STARTED",
      "TRIP_IN_PROGRESS",
      "TRIP_COMPLETED",
      "PAYMENT_PENDING",
      "CANCELLED_BY_DRIVER",
    ];
    if (!driverAllowedTargets.includes(to)) {
      return {
        allowed: false,
        reason: `Drivers cannot transition a booking to ${to}.`,
      };
    }
  }

  return { allowed: true };
}

export function getBookingStatusMeta(status: BookingStatus): {
  label: string;
  tone: "neutral" | "info" | "warning" | "success" | "danger";
} {
  switch (status) {
    case "DRAFT":
      return { label: "Draft", tone: "neutral" };
    case "PENDING_VERIFICATION":
      return { label: "Pending Verification", tone: "warning" };
    case "BOOKING_RECEIVED":
      return { label: "Booking Received", tone: "info" };
    case "PENDING_ASSIGNMENT":
      return { label: "Pending Assignment", tone: "warning" };
    case "DRIVER_ASSIGNED":
      return { label: "Driver Assigned", tone: "info" };
    case "DRIVER_ACCEPTED":
      return { label: "Driver Accepted", tone: "info" };
    case "DRIVER_EN_ROUTE":
      return { label: "Driver En Route", tone: "info" };
    case "DRIVER_ARRIVED":
      return { label: "Driver Arrived", tone: "success" };
    case "TRIP_STARTED":
      return { label: "Trip Started", tone: "success" };
    case "TRIP_IN_PROGRESS":
      return { label: "Trip In Progress", tone: "success" };
    case "TRIP_COMPLETED":
      return { label: "Trip Completed", tone: "success" };
    case "PAYMENT_PENDING":
      return { label: "Payment Pending", tone: "warning" };
    case "PAYMENT_COMPLETED":
      return { label: "Payment Completed", tone: "success" };
    case "CANCELLED_BY_CUSTOMER":
      return { label: "Cancelled by Customer", tone: "danger" };
    case "CANCELLED_BY_DRIVER":
      return { label: "Cancelled by Driver", tone: "danger" };
    case "CANCELLED_BY_ADMIN":
      return { label: "Cancelled by Admin", tone: "danger" };
    case "NO_DRIVER_AVAILABLE":
      return { label: "No Driver Available", tone: "danger" };
  }
}
