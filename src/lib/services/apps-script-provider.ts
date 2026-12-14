import { getServerEnv } from "@/lib/config/env";
import { generateRequestId } from "@/lib/domain/ids";
import { SessionUser } from "@/lib/domain/types";
import {
  AdminDashboardData,
  AgencyBackendProvider,
  CreateBookingInput,
  RegisterCustomerInput,
  RegisterDriverInput,
  ServiceError,
} from "./agency-service";

/**
 * Live Google Apps Script Web App backend provider.
 * Every call passes server-side APPS_SCRIPT_API_SECRET and requestId
 * to the Apps Script doPost router. Never called from browser code directly.
 */
export class AppsScriptProvider implements AgencyBackendProvider {
  readonly mode = "live" as const;

  private async rpc<T>(
    action: string,
    payload: Record<string, unknown>,
    actor?: SessionUser | null
  ): Promise<T> {
    const env = getServerEnv();
    if (!env.appsScriptConfigured) {
      throw new ServiceError(
        "Google Apps Script Web App is not configured. Set APPS_SCRIPT_WEB_APP_URL and APPS_SCRIPT_API_SECRET.",
        503,
        "BACKEND_NOT_CONFIGURED"
      );
    }

    const requestId = generateRequestId();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), env.appsScriptTimeoutMs);

    try {
      const response = await fetch(env.appsScriptUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          action,
          requestId,
          apiSecret: env.appsScriptSecret,
          actor: actor
            ? {
                userId: actor.userId,
                role: actor.role,
                customerId: actor.customerId,
                driverId: actor.driverId,
                email: actor.email,
                fullName: actor.fullName,
              }
            : null,
          payload,
        }),
        signal: controller.signal,
        cache: "no-store",
      });

      const rawText = await response.text();
      let parsed: {
        ok?: boolean;
        data?: T;
        error?: { message?: string; code?: string; statusCode?: number };
      };
      try {
        parsed = JSON.parse(rawText);
      } catch {
        throw new ServiceError(
          `Invalid JSON returned from Apps Script (${response.status})`,
          502,
          "UPSTREAM_INVALID_JSON"
        );
      }

      if (!response.ok || !parsed.ok) {
        throw new ServiceError(
          parsed.error?.message || "Apps Script backend request failed",
          parsed.error?.statusCode || (response.ok ? 400 : response.status),
          parsed.error?.code || "APPS_SCRIPT_ERROR"
        );
      }

      return parsed.data as T;
    } catch (error) {
      if (error instanceof ServiceError) throw error;
      if (error instanceof Error && error.name === "AbortError") {
        throw new ServiceError(
          "Google Apps Script request timed out",
          504,
          "UPSTREAM_TIMEOUT"
        );
      }
      throw new ServiceError(
        error instanceof Error
          ? error.message
          : "Failed to connect to Apps Script backend",
        502,
        "UPSTREAM_UNREACHABLE"
      );
    } finally {
      clearTimeout(timer);
    }
  }

  authenticateUser(identifier: string, password: string) {
    return this.rpc<SessionUser>("authenticateUser", { identifier, password });
  }

  registerCustomer(input: RegisterCustomerInput) {
    return this.rpc<SessionUser>("registerCustomer", { ...input });
  }

  registerDriver(input: RegisterDriverInput) {
    return this.rpc<{ user: SessionUser; driver: Awaited<ReturnType<AgencyBackendProvider["registerDriver"]>>["driver"] }>(
      "registerDriver",
      { ...input }
    );
  }

  getUserById(userId: string) {
    return this.rpc<Awaited<ReturnType<AgencyBackendProvider["getUserById"]>>>(
      "getUserById",
      { userId }
    );
  }

  getCustomerProfile(customerId: string) {
    return this.rpc<
      Awaited<ReturnType<AgencyBackendProvider["getCustomerProfile"]>>
    >("getProfile", { customerId, role: "CUSTOMER" });
  }

  updateCustomerProfile(
    customerId: string,
    patch: Parameters<AgencyBackendProvider["updateCustomerProfile"]>[1]
  ) {
    return this.rpc<
      Awaited<ReturnType<AgencyBackendProvider["updateCustomerProfile"]>>
    >("updateProfile", { customerId, role: "CUSTOMER", patch });
  }

  createBooking(actor: SessionUser, input: CreateBookingInput) {
    return this.rpc<Awaited<ReturnType<AgencyBackendProvider["createBooking"]>>>(
      "createBooking",
      { ...input },
      actor
    );
  }

  getBookings(actor: SessionUser) {
    return this.rpc<Awaited<ReturnType<AgencyBackendProvider["getBookings"]>>>(
      "getBookings",
      {},
      actor
    );
  }

  getBookingById(actor: SessionUser, bookingId: string) {
    return this.rpc<
      Awaited<ReturnType<AgencyBackendProvider["getBookingById"]>>
    >("getBooking", { bookingId }, actor);
  }

  cancelBooking(actor: SessionUser, bookingId: string, reason: string) {
    return this.rpc<
      Awaited<ReturnType<AgencyBackendProvider["cancelBooking"]>>
    >("cancelBooking", { bookingId, reason }, actor);
  }

  getDrivers(actor: SessionUser) {
    return this.rpc<Awaited<ReturnType<AgencyBackendProvider["getDrivers"]>>>(
      "getDrivers",
      {},
      actor
    );
  }

  getDriverById(actor: SessionUser, driverId: string) {
    return this.rpc<
      Awaited<ReturnType<AgencyBackendProvider["getDriverById"]>>
    >("getDriver", { driverId }, actor);
  }

  updateDriverRegistrationStatus(
    admin: SessionUser,
    driverId: string,
    status: Parameters<AgencyBackendProvider["updateDriverRegistrationStatus"]>[2],
    notes?: string
  ) {
    const actionMap: Record<string, string> = {
      APPROVED: "approveDriver",
      REJECTED: "rejectDriver",
      SUSPENDED: "suspendDriver",
    };
    const action = actionMap[status] || "updateDriverStatus";
    return this.rpc<
      Awaited<
        ReturnType<AgencyBackendProvider["updateDriverRegistrationStatus"]>
      >
    >(action, { driverId, status, notes }, admin);
  }

  updateDriverAvailability(
    actor: SessionUser,
    driverId: string,
    availability: Parameters<AgencyBackendProvider["updateDriverAvailability"]>[2]
  ) {
    return this.rpc<
      Awaited<ReturnType<AgencyBackendProvider["updateDriverAvailability"]>>
    >("updateAvailability", { driverId, availability }, actor);
  }

  updateDriverProfile(
    actor: SessionUser,
    driverId: string,
    patch: Parameters<AgencyBackendProvider["updateDriverProfile"]>[2]
  ) {
    return this.rpc<
      Awaited<ReturnType<AgencyBackendProvider["updateDriverProfile"]>>
    >("updateProfile", { driverId, role: "DRIVER", patch }, actor);
  }

  reviewDriverDocument(
    admin: SessionUser,
    documentId: string,
    verificationStatus: "VERIFIED" | "REJECTED",
    rejectionReason?: string
  ) {
    return this.rpc<
      Awaited<ReturnType<AgencyBackendProvider["reviewDriverDocument"]>>
    >(
      "reviewDriverDocument",
      { documentId, verificationStatus, rejectionReason },
      admin
    );
  }

  getEligibleDrivers(admin: SessionUser, bookingId: string) {
    return this.rpc<
      Awaited<ReturnType<AgencyBackendProvider["getEligibleDrivers"]>>
    >("getEligibleDrivers", { bookingId }, admin);
  }

  assignDriver(
    admin: SessionUser,
    bookingId: string,
    driverId: string,
    notes?: string
  ) {
    return this.rpc<Awaited<ReturnType<AgencyBackendProvider["assignDriver"]>>>(
      "assignDriver",
      { bookingId, driverId, notes },
      admin
    );
  }

  reassignDriver(
    admin: SessionUser,
    bookingId: string,
    newDriverId: string,
    notes?: string
  ) {
    return this.rpc<
      Awaited<ReturnType<AgencyBackendProvider["reassignDriver"]>>
    >("reassignDriver", { bookingId, newDriverId, notes }, admin);
  }

  getDriverAssignments(driverId: string) {
    return this.rpc<
      Awaited<ReturnType<AgencyBackendProvider["getDriverAssignments"]>>
    >("getAssignmentHistory", { driverId });
  }

  getAssignmentHistory(actor: SessionUser, bookingId?: string) {
    return this.rpc<
      Awaited<ReturnType<AgencyBackendProvider["getAssignmentHistory"]>>
    >("getAssignmentHistory", { bookingId }, actor);
  }

  acceptAssignment(driverActor: SessionUser, assignmentId: string) {
    return this.rpc<
      Awaited<ReturnType<AgencyBackendProvider["acceptAssignment"]>>
    >("acceptAssignment", { assignmentId }, driverActor);
  }

  rejectAssignment(
    driverActor: SessionUser,
    assignmentId: string,
    reason: string,
    notes?: string
  ) {
    return this.rpc<
      Awaited<ReturnType<AgencyBackendProvider["rejectAssignment"]>>
    >("rejectAssignment", { assignmentId, reason, notes }, driverActor);
  }

  performTripAction(
    driverActor: SessionUser,
    input: Parameters<AgencyBackendProvider["performTripAction"]>[1]
  ) {
    const actionMap: Record<string, string> = {
      EN_ROUTE: "driverEnRoute",
      ARRIVED: "driverArrived",
      START_TRIP: "startTrip",
      IN_PROGRESS: "startTrip",
      COMPLETE_TRIP: "completeTrip",
    };
    return this.rpc<
      Awaited<ReturnType<AgencyBackendProvider["performTripAction"]>>
    >(actionMap[input.action] || "startTrip", input, driverActor);
  }

  getTrips(actor: SessionUser) {
    return this.rpc<Awaited<ReturnType<AgencyBackendProvider["getTrips"]>>>(
      "getTripHistory",
      {},
      actor
    );
  }

  getPayments(actor: SessionUser) {
    return this.rpc<Awaited<ReturnType<AgencyBackendProvider["getPayments"]>>>(
      "getPayments",
      {},
      actor
    );
  }

  recordOrUpdatePayment(
    actor: SessionUser,
    input: Parameters<AgencyBackendProvider["recordOrUpdatePayment"]>[1]
  ) {
    return this.rpc<
      Awaited<ReturnType<AgencyBackendProvider["recordOrUpdatePayment"]>>
    >("updatePaymentStatus", input, actor);
  }

  getDriverEarnings(actor: SessionUser, driverId?: string) {
    return this.rpc<
      Awaited<ReturnType<AgencyBackendProvider["getDriverEarnings"]>>
    >("getDriverEarnings", { driverId }, actor);
  }

  getPayouts(actor: SessionUser, driverId?: string) {
    return this.rpc<Awaited<ReturnType<AgencyBackendProvider["getPayouts"]>>>(
      "getPayouts",
      { driverId },
      actor
    );
  }

  createOrApprovePayout(
    admin: SessionUser,
    driverId: string,
    payoutMethod: string,
    referenceNumber?: string
  ) {
    return this.rpc<
      Awaited<ReturnType<AgencyBackendProvider["createOrApprovePayout"]>>
    >(
      "approvePayout",
      { driverId, payoutMethod, referenceNumber },
      admin
    );
  }

  getPricingRules() {
    return this.rpc<
      Awaited<ReturnType<AgencyBackendProvider["getPricingRules"]>>
    >("getPricingRules", {});
  }

  updatePricingRule(
    admin: SessionUser,
    rule: Parameters<AgencyBackendProvider["updatePricingRule"]>[1]
  ) {
    return this.rpc<
      Awaited<ReturnType<AgencyBackendProvider["updatePricingRule"]>>
    >("updatePricingRule", { rule }, admin);
  }

  getNotifications(actor: SessionUser) {
    return this.rpc<
      Awaited<ReturnType<AgencyBackendProvider["getNotifications"]>>
    >("getNotifications", {}, actor);
  }

  markNotificationRead(actor: SessionUser, notificationId: string) {
    return this.rpc<
      Awaited<ReturnType<AgencyBackendProvider["markNotificationRead"]>>
    >("markNotificationRead", { notificationId }, actor);
  }

  getSupportTickets(actor: SessionUser) {
    return this.rpc<
      Awaited<ReturnType<AgencyBackendProvider["getSupportTickets"]>>
    >("getSupportTickets", {}, actor);
  }

  createSupportTicket(
    actor: SessionUser,
    input: Parameters<AgencyBackendProvider["createSupportTicket"]>[1]
  ) {
    return this.rpc<
      Awaited<ReturnType<AgencyBackendProvider["createSupportTicket"]>>
    >("createSupportTicket", input, actor);
  }

  replyOrUpdateSupportTicket(
    actor: SessionUser,
    ticketId: string,
    input: Parameters<AgencyBackendProvider["replyOrUpdateSupportTicket"]>[2]
  ) {
    return this.rpc<
      Awaited<ReturnType<AgencyBackendProvider["replyOrUpdateSupportTicket"]>>
    >("updateSupportTicket", { ticketId, ...input }, actor);
  }

  getCustomers(admin: SessionUser) {
    return this.rpc<Awaited<ReturnType<AgencyBackendProvider["getCustomers"]>>>(
      "getCustomers",
      {},
      admin
    );
  }

  getServiceAreas() {
    return this.rpc<
      Awaited<ReturnType<AgencyBackendProvider["getServiceAreas"]>>
    >("getServiceAreas", {});
  }

  toggleServiceArea(admin: SessionUser, areaId: string, active: boolean) {
    return this.rpc<
      Awaited<ReturnType<AgencyBackendProvider["toggleServiceArea"]>>
    >("toggleServiceArea", { areaId, active }, admin);
  }

  getAuditLogs(admin: SessionUser) {
    return this.rpc<Awaited<ReturnType<AgencyBackendProvider["getAuditLogs"]>>>(
      "getAuditLogs",
      {},
      admin
    );
  }

  getAdminDashboard(admin: SessionUser) {
    return this.rpc<AdminDashboardData>("getAdminDashboard", {}, admin);
  }

  getFleetLocations(actor: SessionUser, bookingId?: string) {
    return this.rpc<
      Awaited<ReturnType<AgencyBackendProvider["getFleetLocations"]>>
    >("getFleetLocations", { bookingId }, actor);
  }

  updateDriverLocation(
    actor: SessionUser,
    input: Parameters<AgencyBackendProvider["updateDriverLocation"]>[1]
  ) {
    return this.rpc<
      Awaited<ReturnType<AgencyBackendProvider["updateDriverLocation"]>>
    >("updateDriverLocation", input, actor);
  }

  stepDemoFleetLocations(actor: SessionUser) {
    return this.getFleetLocations(actor);
  }

  rateBooking(
    customer: SessionUser,
    input: { bookingId: string; score: number; feedback?: string }
  ) {
    return this.rpc<
      Awaited<ReturnType<AgencyBackendProvider["rateBooking"]>>
    >("rateBooking", input, customer);
  }
}
