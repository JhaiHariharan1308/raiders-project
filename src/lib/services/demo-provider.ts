import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { canTransitionBookingStatus } from "@/lib/domain/booking-lifecycle";
import {
  generateBookingNumber,
  generatePermanentId,
  generatePickupOtp,
  generateRequestId,
  generateTicketNumber,
} from "@/lib/domain/ids";
import {
  calculateBackendFare,
  calculateCancellationFee,
  selectPricingRule,
} from "@/lib/domain/pricing";
import {
  bearingDegrees,
  clampToOperatingRadius,
  isWithinOperatingRadius,
  OPERATING_HUB,
} from "@/lib/domain/offline-map";
import {
  AuditLogRecord,
  BookingAssignmentRecord,
  BookingRecord,
  BookingStatus,
  CustomerRecord,
  DriverAvailabilityStatus,
  DriverDocumentRecord,
  DriverEarningRecord,
  DriverLocationRecord,
  DriverPayoutRecord,
  DriverRecord,
  DriverRegistrationStatus,
  EligibleDriverCandidate,
  FleetUnitLocation,
  NotificationRecord,
  NotificationType,
  PaymentMethod,
  PaymentRecord,
  PaymentStatus,
  PricingRuleRecord,
  ServiceAreaRecord,
  SessionUser,
  SupportTicketRecord,
  SupportTicketStatus,
  TripRecord,
  UserRole,
} from "@/lib/domain/types";
import {
  AdminDashboardData,
  AgencyBackendProvider,
  CreateBookingInput,
  RegisterCustomerInput,
  RegisterDriverInput,
  ServiceError,
} from "./agency-service";
import { createInitialDemoState, DemoDatabaseState } from "./demo-store-seed";

const globalStore = globalThis as typeof globalThis & {
  __drivarzDemoDb?: DemoDatabaseState;
};

function getDemoDb(): DemoDatabaseState {
  if (!globalStore.__drivarzDemoDb) {
    globalStore.__drivarzDemoDb = createInitialDemoState();
  }
  return globalStore.__drivarzDemoDb;
}

export function resetDemoDbForTesting(): void {
  globalStore.__drivarzDemoDb = createInitialDemoState();
}

export class DemoProvider implements AgencyBackendProvider {
  readonly mode = "demo" as const;

  private addAudit(
    actor: SessionUser | { userId: string; role: UserRole | "SYSTEM" },
    action: string,
    entityType: string,
    entityId: string,
    beforeSummary?: string,
    afterSummary?: string
  ) {
    const db = getDemoDb();
    const log: AuditLogRecord = {
      auditId: generatePermanentId("AUD"),
      actorUserId: actor.userId,
      actorRole: actor.role,
      action,
      entityType,
      entityId,
      beforeSummary,
      afterSummary,
      requestId: generateRequestId(),
      createdAt: new Date().toISOString(),
    };
    db.auditLogs.unshift(log);
  }

  private pushNotification(
    recipientUserId: string,
    recipientRole: UserRole,
    type: NotificationType,
    title: string,
    message: string,
    bookingId?: string
  ) {
    const db = getDemoDb();
    const record: NotificationRecord = {
      notificationId: generatePermanentId("NTF"),
      recipientUserId,
      recipientRole,
      type,
      title,
      message,
      bookingId,
      channel: "IN_APP",
      read: false,
      createdAt: new Date().toISOString(),
    };
    db.notifications.unshift(record);
  }

  private notifyAdmins(
    type: NotificationType,
    title: string,
    message: string,
    bookingId?: string
  ) {
    const db = getDemoDb();
    for (const user of db.users) {
      if (user.role === "ADMIN") {
        this.pushNotification(
          user.userId,
          "ADMIN",
          type,
          title,
          message,
          bookingId
        );
      }
    }
  }

  async authenticateUser(
    identifier: string,
    password: string
  ): Promise<SessionUser> {
    const db = getDemoDb();
    const normalized = identifier.trim().toLowerCase();
    const normalizedPhone = identifier.replace(/[\s-]/g, "");

    const user = db.users.find(
      (u) =>
        u.email.toLowerCase() === normalized ||
        u.mobile.replace(/[\s-]/g, "") === normalizedPhone
    );

    if (!user) {
      throw new ServiceError("Invalid credentials", 401, "INVALID_CREDENTIALS");
    }
    if (user.accountStatus === "SUSPENDED") {
      throw new ServiceError(
        "Your account is suspended. Contact agency support.",
        403,
        "ACCOUNT_SUSPENDED"
      );
    }
    const valid = verifyPassword(password, user.passwordSalt, user.passwordHash);
    if (!valid) {
      throw new ServiceError("Invalid credentials", 401, "INVALID_CREDENTIALS");
    }

    user.lastLoginAt = new Date().toISOString();

    const customer = db.customers.find((c) => c.userId === user.userId);
    const driver = db.drivers.find((d) => d.userId === user.userId);

    return {
      userId: user.userId,
      role: user.role,
      fullName: user.fullName,
      email: user.email,
      mobile: user.mobile,
      customerId: customer?.customerId,
      driverId: driver?.driverId,
    };
  }

  async registerCustomer(input: RegisterCustomerInput): Promise<SessionUser> {
    const db = getDemoDb();
    const emailLower = input.email.trim().toLowerCase();
    const phoneNorm = input.mobile.replace(/[\s-]/g, "");

    const duplicate = db.users.find(
      (u) =>
        u.email.toLowerCase() === emailLower ||
        u.mobile.replace(/[\s-]/g, "") === phoneNorm
    );
    if (duplicate) {
      throw new ServiceError(
        "An account with this email or mobile already exists.",
        409,
        "DUPLICATE_ACCOUNT"
      );
    }

    const now = new Date().toISOString();
    const { salt, hash } = hashPassword(input.password);
    const userId = generatePermanentId("USR");
    const customerId = generatePermanentId("CUS");

    db.users.push({
      userId,
      role: "CUSTOMER",
      fullName: input.fullName.trim(),
      mobile: input.mobile.trim(),
      email: emailLower,
      passwordHash: hash,
      passwordSalt: salt,
      accountStatus: "ACTIVE",
      createdAt: now,
      updatedAt: now,
    });

    db.customers.push({
      customerId,
      userId,
      fullName: input.fullName.trim(),
      mobile: input.mobile.trim(),
      email: emailLower,
      city: input.city.trim(),
      savedLocations: [],
      totalBookings: 0,
      createdAt: now,
      updatedAt: now,
    });

    return {
      userId,
      role: "CUSTOMER",
      fullName: input.fullName.trim(),
      email: emailLower,
      mobile: input.mobile.trim(),
      customerId,
    };
  }

  async registerDriver(
    input: RegisterDriverInput
  ): Promise<{ user: SessionUser; driver: DriverRecord }> {
    const db = getDemoDb();
    const emailLower = input.email.trim().toLowerCase();
    const phoneNorm = input.mobile.replace(/[\s-]/g, "");

    const duplicate = db.users.find(
      (u) =>
        u.email.toLowerCase() === emailLower ||
        u.mobile.replace(/[\s-]/g, "") === phoneNorm
    );
    if (duplicate) {
      throw new ServiceError(
        "An account with this email or mobile already exists.",
        409,
        "DUPLICATE_ACCOUNT"
      );
    }

    const now = new Date().toISOString();
    const { salt, hash } = hashPassword(input.password);
    const userId = generatePermanentId("USR");
    const driverId = generatePermanentId("DRV");

    db.users.push({
      userId,
      role: "DRIVER",
      fullName: input.fullName.trim(),
      mobile: input.mobile.trim(),
      email: emailLower,
      passwordHash: hash,
      passwordSalt: salt,
      accountStatus: "PENDING",
      createdAt: now,
      updatedAt: now,
    });

    const driver: DriverRecord = {
      driverId,
      userId,
      fullName: input.fullName.trim(),
      mobile: input.mobile.trim(),
      email: emailLower,
      dateOfBirth: input.dateOfBirth,
      address: input.address,
      city: input.city,
      experienceYears: input.experienceYears,
      licenceNumber: input.licenceNumber.toUpperCase(),
      licenceExpiryDate: input.licenceExpiryDate,
      emergencyContactName: input.emergencyContactName,
      emergencyContactPhone: input.emergencyContactPhone,
      registrationStatus: "UNDER_REVIEW",
      availabilityStatus: "OFFLINE",
      rating: 0,
      totalTrips: 0,
      acceptanceRate: 100,
      serviceAreas: input.serviceAreas,
      languages: input.languages,
      manualTransmission: input.manualTransmission,
      automaticTransmission: input.automaticTransmission,
      vehicleCategories: input.vehicleCategories,
      documentsValid: false,
      joinedAt: now,
      updatedAt: now,
      verificationNotes: "Submitted online onboarding application.",
    };
    db.drivers.push(driver);

    const docEntries: Array<{
      type: DriverDocumentRecord["documentType"];
      fileName?: string;
    }> = [
      { type: "PROFILE_PHOTO", fileName: input.documents.profilePhotoName },
      { type: "LICENCE_FRONT", fileName: input.documents.licenceFrontName },
      { type: "LICENCE_BACK", fileName: input.documents.licenceBackName },
      { type: "ADDRESS_PROOF", fileName: input.documents.addressProofName },
      { type: "OTHER", fileName: input.documents.otherDocumentName },
    ];

    for (const item of docEntries) {
      if (item.fileName) {
        db.driverDocuments.push({
          documentId: generatePermanentId("DOC"),
          driverId,
          documentType: item.type,
          fileName: item.fileName,
          driveFileId: `restricted-drive-pending-${generatePermanentId("FILE")}`,
          restrictedAccessNote:
            "Demo placeholder. In live mode, uploaded to restricted Google Drive folder.",
          verificationStatus: "PENDING",
          uploadedAt: now,
        });
      }
    }

    this.notifyAdmins(
      "SUPPORT_UPDATE",
      `New Driver Onboarding: ${driver.fullName}`,
      `${driver.fullName} (${driver.city}, ${driver.experienceYears} yrs exp) is awaiting document review.`
    );

    return {
      user: {
        userId,
        role: "DRIVER",
        fullName: driver.fullName,
        email: driver.email,
        mobile: driver.mobile,
        driverId,
      },
      driver,
    };
  }

  async getUserById(userId: string) {
    const db = getDemoDb();
    return db.users.find((u) => u.userId === userId) || null;
  }

  async getCustomerProfile(customerId: string) {
    const db = getDemoDb();
    return db.customers.find((c) => c.customerId === customerId) || null;
  }

  async updateCustomerProfile(
    customerId: string,
    patch: Partial<
      Pick<
        CustomerRecord,
        | "fullName"
        | "mobile"
        | "city"
        | "defaultVehicleCategory"
        | "defaultTransmission"
        | "savedLocations"
      >
    >
  ) {
    const db = getDemoDb();
    const customer = db.customers.find((c) => c.customerId === customerId);
    if (!customer) {
      throw new ServiceError("Customer not found", 404, "NOT_FOUND");
    }
    Object.assign(customer, patch, { updatedAt: new Date().toISOString() });
    const user = db.users.find((u) => u.userId === customer.userId);
    if (user && patch.fullName) user.fullName = patch.fullName;
    if (user && patch.mobile) user.mobile = patch.mobile;
    return customer;
  }

  async createBooking(
    actor: SessionUser,
    input: CreateBookingInput
  ): Promise<BookingRecord> {
    if (actor.role !== "CUSTOMER" && actor.role !== "ADMIN") {
      throw new ServiceError(
        "Only customers or admins can create bookings",
        403,
        "FORBIDDEN"
      );
    }
    const db = getDemoDb();
    const customer =
      db.customers.find((c) => c.customerId === actor.customerId) ||
      db.customers.find((c) => c.userId === actor.userId);

    const customerId = customer?.customerId || actor.customerId || "CUS-WALKIN";
    const rule = selectPricingRule(
      db.pricingRules,
      input.tripType,
      input.vehicleCategory
    );

    // Fare calculation ALWAYS computed on backend
    const fareBreakdown = calculateBackendFare({
      tripType: input.tripType,
      vehicleCategory: input.vehicleCategory,
      estimatedHours: input.estimatedHours,
      estimatedDistanceKm: input.estimatedDistanceKm,
      pickupTime: input.pickupTime,
      extraStopsCount: input.extraStops.length,
      rule,
    });

    const now = new Date().toISOString();
    const bookingId = generatePermanentId("BKG");
    const bookingNumber = generateBookingNumber(db.bookingCounter++);

    const booking: BookingRecord = {
      bookingId,
      bookingNumber,
      customerId,
      customerName: input.customerName,
      customerMobile: input.customerMobile,
      customerEmail: input.customerEmail,
      pickupAddress: input.pickupAddress,
      pickupLandmark: input.pickupLandmark,
      pickupLatitude: input.pickupLatitude,
      pickupLongitude: input.pickupLongitude,
      pickupDate: input.pickupDate,
      pickupTime: input.pickupTime,
      dropAddress: input.dropAddress,
      dropLandmark: input.dropLandmark,
      dropLatitude: input.dropLatitude,
      dropLongitude: input.dropLongitude,
      tripType: input.tripType,
      vehicleCategory: input.vehicleCategory,
      transmissionType: input.transmissionType,
      estimatedHours: input.estimatedHours,
      estimatedDistanceKm: input.estimatedDistanceKm,
      passengers: input.passengers,
      extraStops: input.extraStops,
      specialInstructions: input.specialInstructions,
      serviceCity: input.serviceCity,
      status: "PENDING_ASSIGNMENT",
      statusHistory: [
        {
          status: "BOOKING_RECEIVED",
          changedAt: now,
          changedByUserId: actor.userId,
          changedByRole: actor.role,
          note: "Booking submitted",
        },
        {
          status: "PENDING_ASSIGNMENT",
          changedAt: now,
          changedByUserId: "SYSTEM",
          changedByRole: "SYSTEM",
          note: "Ready for dispatcher driver allocation",
        },
      ],
      pickupOtp: generatePickupOtp(),
      fareBreakdown,
      paymentStatus: "UNPAID",
      createdAt: now,
      updatedAt: now,
    };

    db.bookings.unshift(booking);
    if (customer) {
      customer.totalBookings += 1;
      customer.updatedAt = now;
    }

    this.pushNotification(
      actor.userId,
      "CUSTOMER",
      "BOOKING_CONFIRMATION",
      `Booking ${booking.bookingNumber} Confirmed`,
      `Your ${booking.tripType.replace("_", " ")} driver request for ${booking.pickupDate} at ${booking.pickupTime} is queued for assignment.`,
      booking.bookingId
    );
    this.notifyAdmins(
      "BOOKING_CONFIRMATION",
      `New Booking ${booking.bookingNumber}`,
      `${booking.customerName} requested a ${booking.vehicleCategory} (${booking.transmissionType}) driver in ${booking.serviceCity}.`,
      booking.bookingId
    );

    return booking;
  }

  async getBookings(actor: SessionUser): Promise<BookingRecord[]> {
    const db = getDemoDb();
    if (actor.role === "ADMIN") {
      return [...db.bookings];
    }
    if (actor.role === "CUSTOMER") {
      return db.bookings.filter((b) => b.customerId === actor.customerId);
    }
    if (actor.role === "DRIVER") {
      return db.bookings.filter((b) => b.assignedDriverId === actor.driverId);
    }
    return [];
  }

  async getBookingById(
    actor: SessionUser,
    bookingId: string
  ): Promise<BookingRecord | null> {
    const db = getDemoDb();
    const booking = db.bookings.find((b) => b.bookingId === bookingId) || null;
    if (!booking) return null;

    if (actor.role === "ADMIN") return booking;
    if (actor.role === "CUSTOMER" && booking.customerId === actor.customerId) {
      return booking;
    }
    if (
      actor.role === "DRIVER" &&
      booking.assignedDriverId === actor.driverId
    ) {
      return booking;
    }
    throw new ServiceError(
      "You are not authorized to access this booking",
      403,
      "FORBIDDEN"
    );
  }

  async cancelBooking(
    actor: SessionUser,
    bookingId: string,
    reason: string
  ): Promise<BookingRecord> {
    const db = getDemoDb();
    const booking = db.bookings.find((b) => b.bookingId === bookingId);
    if (!booking) {
      throw new ServiceError("Booking not found", 404, "NOT_FOUND");
    }

    let targetStatus: BookingStatus;
    if (actor.role === "CUSTOMER") {
      if (booking.customerId !== actor.customerId) {
        throw new ServiceError("Forbidden", 403, "FORBIDDEN");
      }
      targetStatus = "CANCELLED_BY_CUSTOMER";
    } else if (actor.role === "DRIVER") {
      if (booking.assignedDriverId !== actor.driverId) {
        throw new ServiceError("Forbidden", 403, "FORBIDDEN");
      }
      targetStatus = "CANCELLED_BY_DRIVER";
    } else if (actor.role === "ADMIN") {
      targetStatus = "CANCELLED_BY_ADMIN";
    } else {
      throw new ServiceError("Forbidden", 403, "FORBIDDEN");
    }

    const check = canTransitionBookingStatus(
      booking.status,
      targetStatus,
      actor.role
    );
    if (!check.allowed) {
      throw new ServiceError(check.reason || "Invalid transition", 400);
    }

    const now = new Date().toISOString();
    const rule = selectPricingRule(
      db.pricingRules,
      booking.tripType,
      booking.vehicleCategory
    );
    const fee =
      actor.role === "CUSTOMER"
        ? calculateCancellationFee(booking.status, rule)
        : 0;

    const previousStatus = booking.status;
    booking.status = targetStatus;
    booking.cancellationReason = reason;
    booking.cancelledBy = actor.role;
    booking.fareBreakdown = {
      ...booking.fareBreakdown,
      cancellationFee: fee,
    };
    booking.statusHistory.push({
      status: targetStatus,
      changedAt: now,
      changedByUserId: actor.userId,
      changedByRole: actor.role,
      note: `${reason}${fee > 0 ? ` (Cancellation fee: ₹${fee})` : ""}`,
    });

    // Release driver if assigned
    if (booking.assignedDriverId) {
      const driver = db.drivers.find(
        (d) => d.driverId === booking.assignedDriverId
      );
      if (driver && driver.registrationStatus === "APPROVED") {
        driver.availabilityStatus = "AVAILABLE";
        driver.updatedAt = now;
      }
    }

    // If driver cancelled, automatically return booking to dispatch queue!
    if (targetStatus === "CANCELLED_BY_DRIVER") {
      booking.assignedDriverId = undefined;
      booking.assignedDriverName = undefined;
      booking.assignedDriverMobile = undefined;
      booking.status = "PENDING_ASSIGNMENT";
      booking.statusHistory.push({
        status: "PENDING_ASSIGNMENT",
        changedAt: now,
        changedByUserId: "SYSTEM",
        changedByRole: "SYSTEM",
        note: "Returned to dispatch queue after driver cancellation",
      });
    }

    booking.updatedAt = now;

    if (actor.role === "ADMIN") {
      this.addAudit(
        actor,
        "CANCEL_BOOKING",
        "Booking",
        booking.bookingId,
        `status=${previousStatus}`,
        `status=${booking.status}, reason=${reason}`
      );
    }

    const customer = db.customers.find(
      (c) => c.customerId === booking.customerId
    );
    if (customer) {
      this.pushNotification(
        customer.userId,
        "CUSTOMER",
        "CANCELLATION",
        `Booking ${booking.bookingNumber} Update`,
        targetStatus === "CANCELLED_BY_DRIVER"
          ? `Assigned driver could not proceed. Dispatch is assigning a replacement driver immediately.`
          : `Booking cancelled (${reason}).`,
        booking.bookingId
      );
    }

    this.notifyAdmins(
      "CANCELLATION",
      `Booking ${booking.bookingNumber} Cancelled (${actor.role})`,
      reason,
      booking.bookingId
    );

    return booking;
  }

  async getDrivers(actor: SessionUser): Promise<DriverRecord[]> {
    const db = getDemoDb();
    if (actor.role === "ADMIN") {
      return [...db.drivers];
    }
    if (actor.role === "DRIVER") {
      return db.drivers.filter((d) => d.driverId === actor.driverId);
    }
    throw new ServiceError("Forbidden", 403, "FORBIDDEN");
  }

  async getDriverById(actor: SessionUser, driverId: string) {
    const db = getDemoDb();
    if (actor.role === "DRIVER" && actor.driverId !== driverId) {
      throw new ServiceError("Forbidden", 403, "FORBIDDEN");
    }
    if (actor.role === "CUSTOMER") {
      throw new ServiceError("Forbidden", 403, "FORBIDDEN");
    }
    const driver = db.drivers.find((d) => d.driverId === driverId);
    if (!driver) return null;

    return {
      driver,
      documents: db.driverDocuments.filter((doc) => doc.driverId === driverId),
      assignments: db.assignments.filter((a) => a.driverId === driverId),
      trips: db.trips.filter((t) => t.driverId === driverId),
      earnings: db.driverEarnings.filter((e) => e.driverId === driverId),
    };
  }

  async updateDriverRegistrationStatus(
    admin: SessionUser,
    driverId: string,
    status: DriverRegistrationStatus,
    notes?: string
  ): Promise<DriverRecord> {
    if (admin.role !== "ADMIN") {
      throw new ServiceError("Admin access required", 403, "FORBIDDEN");
    }
    const db = getDemoDb();
    const driver = db.drivers.find((d) => d.driverId === driverId);
    if (!driver) {
      throw new ServiceError("Driver not found", 404, "NOT_FOUND");
    }
    const prev = driver.registrationStatus;
    const now = new Date().toISOString();
    driver.registrationStatus = status;
    driver.verificationNotes = notes || driver.verificationNotes;
    driver.updatedAt = now;

    const user = db.users.find((u) => u.userId === driver.userId);
    if (status === "APPROVED") {
      driver.documentsValid = true;
      if (driver.availabilityStatus === "SUSPENDED") {
        driver.availabilityStatus = "OFFLINE";
      }
      if (user) user.accountStatus = "ACTIVE";
      // Mark pending documents verified on approval if none rejected
      for (const doc of db.driverDocuments) {
        if (doc.driverId === driverId && doc.verificationStatus === "PENDING") {
          doc.verificationStatus = "VERIFIED";
          doc.reviewedBy = admin.userId;
          doc.reviewedAt = now;
        }
      }
    } else if (status === "SUSPENDED" || status === "REJECTED") {
      driver.availabilityStatus = "SUSPENDED";
      if (user) user.accountStatus = "SUSPENDED";
    }

    this.addAudit(
      admin,
      `DRIVER_${status}`,
      "Driver",
      driverId,
      `registrationStatus=${prev}`,
      `registrationStatus=${status}${notes ? `, notes=${notes}` : ""}`
    );

    this.pushNotification(
      driver.userId,
      "DRIVER",
      "SUPPORT_UPDATE",
      `Driver Account ${status.replace("_", " ")}`,
      notes || `Your driver verification status was updated to ${status}.`
    );

    return driver;
  }

  async updateDriverAvailability(
    actor: SessionUser,
    driverId: string,
    availability: DriverAvailabilityStatus
  ): Promise<DriverRecord> {
    if (actor.role === "DRIVER" && actor.driverId !== driverId) {
      throw new ServiceError("Forbidden", 403, "FORBIDDEN");
    }
    if (actor.role === "CUSTOMER") {
      throw new ServiceError("Forbidden", 403, "FORBIDDEN");
    }

    const db = getDemoDb();
    const driver = db.drivers.find((d) => d.driverId === driverId);
    if (!driver) {
      throw new ServiceError("Driver not found", 404, "NOT_FOUND");
    }
    if (
      availability === "AVAILABLE" &&
      (driver.registrationStatus !== "APPROVED" || !driver.documentsValid)
    ) {
      throw new ServiceError(
        "Driver must be APPROVED with valid documents before going Online.",
        400,
        "DRIVER_NOT_ELIGIBLE"
      );
    }
    if (driver.availabilityStatus === "ON_TRIP" && availability === "OFFLINE") {
      throw new ServiceError(
        "Cannot go offline while an active trip is in progress.",
        400,
        "ACTIVE_TRIP_IN_PROGRESS"
      );
    }

    driver.availabilityStatus = availability;
    driver.updatedAt = new Date().toISOString();
    return driver;
  }

  async updateDriverProfile(
    actor: SessionUser,
    driverId: string,
    patch: Partial<
      Pick<
        DriverRecord,
        | "address"
        | "city"
        | "emergencyContactName"
        | "emergencyContactPhone"
        | "serviceAreas"
        | "languages"
      >
    >
  ): Promise<DriverRecord> {
    if (actor.role === "DRIVER" && actor.driverId !== driverId) {
      throw new ServiceError("Forbidden", 403, "FORBIDDEN");
    }
    if (actor.role === "CUSTOMER") {
      throw new ServiceError("Forbidden", 403, "FORBIDDEN");
    }
    const db = getDemoDb();
    const driver = db.drivers.find((d) => d.driverId === driverId);
    if (!driver) {
      throw new ServiceError("Driver not found", 404, "NOT_FOUND");
    }
    Object.assign(driver, patch, { updatedAt: new Date().toISOString() });
    return driver;
  }

  async reviewDriverDocument(
    admin: SessionUser,
    documentId: string,
    verificationStatus: "VERIFIED" | "REJECTED",
    rejectionReason?: string
  ): Promise<DriverDocumentRecord> {
    if (admin.role !== "ADMIN") {
      throw new ServiceError("Admin access required", 403, "FORBIDDEN");
    }
    const db = getDemoDb();
    const doc = db.driverDocuments.find((d) => d.documentId === documentId);
    if (!doc) {
      throw new ServiceError("Document not found", 404, "NOT_FOUND");
    }
    const now = new Date().toISOString();
    doc.verificationStatus = verificationStatus;
    doc.reviewedBy = admin.userId;
    doc.reviewedAt = now;
    doc.rejectionReason = rejectionReason;

    const driverDocs = db.driverDocuments.filter(
      (d) => d.driverId === doc.driverId
    );
    const driver = db.drivers.find((d) => d.driverId === doc.driverId);
    if (driver) {
      driver.documentsValid =
        driverDocs.length > 0 &&
        driverDocs.every((d) => d.verificationStatus === "VERIFIED");
      driver.updatedAt = now;
    }

    this.addAudit(
      admin,
      "REVIEW_DRIVER_DOCUMENT",
      "DriverDocument",
      documentId,
      undefined,
      `status=${verificationStatus}`
    );

    return doc;
  }

  private evaluateDriverEligibility(
    driver: DriverRecord,
    booking: BookingRecord,
    db: DemoDatabaseState
  ): EligibleDriverCandidate {
    const reasons: string[] = [];
    const today = new Date().toISOString().slice(0, 10);

    if (driver.registrationStatus !== "APPROVED") {
      reasons.push(`Registration status is ${driver.registrationStatus}`);
    }
    if (!driver.documentsValid) {
      reasons.push("Documents are not fully verified");
    }
    if (driver.licenceExpiryDate < today) {
      reasons.push("Driving licence expired");
    }
    if (driver.availabilityStatus !== "AVAILABLE") {
      reasons.push(`Currently ${driver.availabilityStatus}`);
    }
    if (
      booking.transmissionType === "AUTOMATIC" &&
      !driver.automaticTransmission
    ) {
      reasons.push("Not certified for Automatic transmission");
    }
    if (booking.transmissionType === "MANUAL" && !driver.manualTransmission) {
      reasons.push("Not certified for Manual transmission");
    }
    if (!driver.vehicleCategories.includes(booking.vehicleCategory)) {
      reasons.push(`No ${booking.vehicleCategory} skill listed`);
    }
    if (
      !driver.serviceAreas.some(
        (area) => area.toLowerCase() === booking.serviceCity.toLowerCase()
      )
    ) {
      reasons.push(`Outside service city (${booking.serviceCity})`);
    }

    const hasConflict = db.bookings.some(
      (b) =>
        b.bookingId !== booking.bookingId &&
        b.assignedDriverId === driver.driverId &&
        b.pickupDate === booking.pickupDate &&
        [
          "DRIVER_ASSIGNED",
          "DRIVER_ACCEPTED",
          "DRIVER_EN_ROUTE",
          "DRIVER_ARRIVED",
          "TRIP_STARTED",
          "TRIP_IN_PROGRESS",
        ].includes(b.status)
    );
    if (hasConflict) {
      reasons.push("Conflicting active booking on this date");
    }

    const eligible = reasons.length === 0;
    const distanceKm = Number(
      (2.4 + (driver.driverId.charCodeAt(driver.driverId.length - 1) % 7) * 1.1).toFixed(1)
    );
    const matchScore = eligible
      ? Math.round(
          driver.rating * 12 +
            driver.acceptanceRate * 0.3 +
            Math.min(driver.experienceYears, 15) * 1.5 -
            distanceKm
        )
      : 0;

    return {
      driver,
      matchScore,
      distanceKm,
      eligible,
      ineligibleReasons: reasons,
    };
  }

  async getEligibleDrivers(
    admin: SessionUser,
    bookingId: string
  ): Promise<EligibleDriverCandidate[]> {
    if (admin.role !== "ADMIN") {
      throw new ServiceError("Admin access required", 403, "FORBIDDEN");
    }
    const db = getDemoDb();
    const booking = db.bookings.find((b) => b.bookingId === bookingId);
    if (!booking) {
      throw new ServiceError("Booking not found", 404, "NOT_FOUND");
    }

    return db.drivers
      .map((driver) => this.evaluateDriverEligibility(driver, booking, db))
      .sort((a, b) => Number(b.eligible) - Number(a.eligible) || b.matchScore - a.matchScore);
  }

  async assignDriver(
    admin: SessionUser,
    bookingId: string,
    driverId: string,
    notes?: string
  ) {
    if (admin.role !== "ADMIN") {
      throw new ServiceError("Admin access required", 403, "FORBIDDEN");
    }
    const db = getDemoDb();
    const booking = db.bookings.find((b) => b.bookingId === bookingId);
    if (!booking) {
      throw new ServiceError("Booking not found", 404, "NOT_FOUND");
    }
    const driver = db.drivers.find((d) => d.driverId === driverId);
    if (!driver) {
      throw new ServiceError("Driver not found", 404, "NOT_FOUND");
    }

    const check = canTransitionBookingStatus(
      booking.status,
      "DRIVER_ASSIGNED",
      "ADMIN"
    );
    if (!check.allowed) {
      throw new ServiceError(
        check.reason || "Booking cannot be assigned in its current state",
        400,
        "INVALID_BOOKING_STATE"
      );
    }

    const eligibility = this.evaluateDriverEligibility(driver, booking, db);
    if (!eligibility.eligible) {
      throw new ServiceError(
        `Driver is not eligible: ${eligibility.ineligibleReasons.join("; ")}`,
        400,
        "DRIVER_INELIGIBLE"
      );
    }

    // Prevent duplicate pending assignment for same booking
    const duplicatePending = db.assignments.find(
      (a) =>
        a.bookingId === bookingId &&
        a.driverId === driverId &&
        a.status === "PENDING_RESPONSE"
    );
    if (duplicatePending) {
      throw new ServiceError(
        "This driver already has a pending assignment for this booking",
        409,
        "DUPLICATE_ASSIGNMENT"
      );
    }

    const now = new Date().toISOString();
    const prevStatus = booking.status;

    const assignment: BookingAssignmentRecord = {
      assignmentId: generatePermanentId("ASG"),
      bookingId,
      bookingNumber: booking.bookingNumber,
      driverId,
      driverName: driver.fullName,
      assignedByUserId: admin.userId,
      status: "PENDING_RESPONSE",
      assignedAt: now,
      notes,
    };
    db.assignments.unshift(assignment);

    booking.status = "DRIVER_ASSIGNED";
    booking.assignedDriverId = driver.driverId;
    booking.assignedDriverName = driver.fullName;
    booking.assignedDriverMobile = driver.mobile;
    booking.updatedAt = now;
    booking.statusHistory.push({
      status: "DRIVER_ASSIGNED",
      changedAt: now,
      changedByUserId: admin.userId,
      changedByRole: "ADMIN",
      note: `Assigned to ${driver.fullName} (${driver.driverId})`,
    });

    driver.availabilityStatus = "RESERVED";
    driver.updatedAt = now;

    this.addAudit(
      admin,
      "ASSIGN_DRIVER",
      "Booking",
      bookingId,
      `status=${prevStatus}`,
      `status=DRIVER_ASSIGNED, driverId=${driverId}`
    );

    this.pushNotification(
      driver.userId,
      "DRIVER",
      "DRIVER_ASSIGNED",
      `New Assignment: ${booking.bookingNumber}`,
      `${booking.pickupDate} ${booking.pickupTime} • ${booking.pickupAddress} → ${booking.dropAddress}`,
      bookingId
    );

    const customer = db.customers.find(
      (c) => c.customerId === booking.customerId
    );
    if (customer) {
      this.pushNotification(
        customer.userId,
        "CUSTOMER",
        "DRIVER_ASSIGNED",
        `Driver Assigned for ${booking.bookingNumber}`,
        `${driver.fullName} has been assigned to your booking and is confirming now.`,
        bookingId
      );
    }

    return { booking, assignment };
  }

  async reassignDriver(
    admin: SessionUser,
    bookingId: string,
    newDriverId: string,
    notes?: string
  ) {
    if (admin.role !== "ADMIN") {
      throw new ServiceError("Admin access required", 403, "FORBIDDEN");
    }
    const db = getDemoDb();
    const booking = db.bookings.find((b) => b.bookingId === bookingId);
    if (!booking) {
      throw new ServiceError("Booking not found", 404, "NOT_FOUND");
    }

    if (
      ![
        "PENDING_ASSIGNMENT",
        "DRIVER_ASSIGNED",
        "DRIVER_ACCEPTED",
        "NO_DRIVER_AVAILABLE",
      ].includes(booking.status)
    ) {
      throw new ServiceError(
        `Cannot reassign driver when booking is ${booking.status}`,
        400,
        "INVALID_BOOKING_STATE"
      );
    }

    const now = new Date().toISOString();

    if (booking.assignedDriverId) {
      const oldDriver = db.drivers.find(
        (d) => d.driverId === booking.assignedDriverId
      );
      if (oldDriver && oldDriver.registrationStatus === "APPROVED") {
        oldDriver.availabilityStatus = "AVAILABLE";
        oldDriver.updatedAt = now;
      }
      for (const a of db.assignments) {
        if (
          a.bookingId === bookingId &&
          (a.status === "PENDING_RESPONSE" || a.status === "ACCEPTED")
        ) {
          a.status = "REASSIGNED";
          a.respondedAt = now;
        }
      }
      booking.status = "PENDING_ASSIGNMENT";
      booking.assignedDriverId = undefined;
      booking.assignedDriverName = undefined;
      booking.assignedDriverMobile = undefined;
      booking.statusHistory.push({
        status: "PENDING_ASSIGNMENT",
        changedAt: now,
        changedByUserId: admin.userId,
        changedByRole: "ADMIN",
        note: `Reassigning driver${notes ? `: ${notes}` : ""}`,
      });
    }

    return this.assignDriver(admin, bookingId, newDriverId, notes);
  }

  async getDriverAssignments(driverId: string) {
    const db = getDemoDb();
    return db.assignments.filter((a) => a.driverId === driverId);
  }

  async getAssignmentHistory(actor: SessionUser, bookingId?: string) {
    const db = getDemoDb();
    let list = [...db.assignments];
    if (actor.role === "DRIVER") {
      list = list.filter((a) => a.driverId === actor.driverId);
    } else if (actor.role === "CUSTOMER") {
      const customerBookingIds = new Set(
        db.bookings
          .filter((b) => b.customerId === actor.customerId)
          .map((b) => b.bookingId)
      );
      list = list.filter((a) => customerBookingIds.has(a.bookingId));
    }
    if (bookingId) {
      list = list.filter((a) => a.bookingId === bookingId);
    }
    return list;
  }

  async acceptAssignment(driverActor: SessionUser, assignmentId: string) {
    if (driverActor.role !== "DRIVER") {
      throw new ServiceError("Driver role required", 403, "FORBIDDEN");
    }
    const db = getDemoDb();
    const assignment = db.assignments.find(
      (a) => a.assignmentId === assignmentId
    );
    if (!assignment) {
      throw new ServiceError("Assignment not found", 404, "NOT_FOUND");
    }
    if (assignment.driverId !== driverActor.driverId) {
      throw new ServiceError("Not your assignment", 403, "FORBIDDEN");
    }
    if (assignment.status !== "PENDING_RESPONSE") {
      throw new ServiceError(
        `Assignment already ${assignment.status}`,
        400,
        "INVALID_ASSIGNMENT_STATE"
      );
    }

    const driver = db.drivers.find((d) => d.driverId === assignment.driverId);
    if (
      !driver ||
      driver.registrationStatus !== "APPROVED" ||
      !driver.documentsValid
    ) {
      throw new ServiceError(
        "Driver account is not eligible to accept assignments",
        403,
        "DRIVER_INELIGIBLE"
      );
    }

    const booking = db.bookings.find((b) => b.bookingId === assignment.bookingId);
    if (!booking) {
      throw new ServiceError("Booking not found", 404, "NOT_FOUND");
    }

    const check = canTransitionBookingStatus(
      booking.status,
      "DRIVER_ACCEPTED",
      "DRIVER"
    );
    if (!check.allowed) {
      throw new ServiceError(check.reason || "Invalid transition", 400);
    }

    const now = new Date().toISOString();
    assignment.status = "ACCEPTED";
    assignment.respondedAt = now;

    booking.status = "DRIVER_ACCEPTED";
    booking.updatedAt = now;
    booking.statusHistory.push({
      status: "DRIVER_ACCEPTED",
      changedAt: now,
      changedByUserId: driverActor.userId,
      changedByRole: "DRIVER",
      note: `${driver.fullName} accepted the booking`,
    });

    driver.availabilityStatus = "ASSIGNED";
    driver.updatedAt = now;

    const customer = db.customers.find(
      (c) => c.customerId === booking.customerId
    );
    if (customer) {
      this.pushNotification(
        customer.userId,
        "CUSTOMER",
        "DRIVER_ACCEPTED",
        `Driver Confirmed for ${booking.bookingNumber}`,
        `${driver.fullName} accepted your trip. Pickup OTP: ${booking.pickupOtp}`,
        booking.bookingId
      );
    }
    this.notifyAdmins(
      "DRIVER_ACCEPTED",
      `${driver.fullName} accepted ${booking.bookingNumber}`,
      `Trip is scheduled for ${booking.pickupDate} ${booking.pickupTime}.`,
      booking.bookingId
    );

    return { booking, assignment };
  }

  async rejectAssignment(
    driverActor: SessionUser,
    assignmentId: string,
    reason: string,
    notes?: string
  ) {
    if (driverActor.role !== "DRIVER") {
      throw new ServiceError("Driver role required", 403, "FORBIDDEN");
    }
    const db = getDemoDb();
    const assignment = db.assignments.find(
      (a) => a.assignmentId === assignmentId
    );
    if (!assignment) {
      throw new ServiceError("Assignment not found", 404, "NOT_FOUND");
    }
    if (assignment.driverId !== driverActor.driverId) {
      throw new ServiceError("Not your assignment", 403, "FORBIDDEN");
    }
    if (assignment.status !== "PENDING_RESPONSE") {
      throw new ServiceError(
        `Assignment already ${assignment.status}`,
        400,
        "INVALID_ASSIGNMENT_STATE"
      );
    }

    const booking = db.bookings.find((b) => b.bookingId === assignment.bookingId);
    if (!booking) {
      throw new ServiceError("Booking not found", 404, "NOT_FOUND");
    }

    const now = new Date().toISOString();
    assignment.status = "REJECTED";
    assignment.rejectionReason = reason;
    assignment.notes = notes;
    assignment.respondedAt = now;

    booking.status = "PENDING_ASSIGNMENT";
    booking.assignedDriverId = undefined;
    booking.assignedDriverName = undefined;
    booking.assignedDriverMobile = undefined;
    booking.updatedAt = now;
    booking.statusHistory.push({
      status: "PENDING_ASSIGNMENT",
      changedAt: now,
      changedByUserId: driverActor.userId,
      changedByRole: "DRIVER",
      note: `Driver rejected (${reason}). Returned to dispatch queue.`,
    });

    const driver = db.drivers.find((d) => d.driverId === assignment.driverId);
    if (driver && driver.registrationStatus === "APPROVED") {
      driver.availabilityStatus = "AVAILABLE";
      driver.acceptanceRate = Math.max(50, driver.acceptanceRate - 1);
      driver.updatedAt = now;
    }

    this.notifyAdmins(
      "DRIVER_REJECTED",
      `Driver Rejected ${booking.bookingNumber}`,
      `${assignment.driverName} declined (${reason}). Booking returned to queue.`,
      booking.bookingId
    );

    return { booking, assignment };
  }

  async performTripAction(
    driverActor: SessionUser,
    input: {
      bookingId: string;
      action:
        | "EN_ROUTE"
        | "ARRIVED"
        | "START_TRIP"
        | "IN_PROGRESS"
        | "COMPLETE_TRIP";
      otp?: string;
      locationText?: string;
      actualDistanceKm?: number;
      notes?: string;
    }
  ): Promise<{ booking: BookingRecord; trip: TripRecord }> {
    if (driverActor.role !== "DRIVER") {
      throw new ServiceError("Driver role required", 403, "FORBIDDEN");
    }
    const db = getDemoDb();
    const booking = db.bookings.find((b) => b.bookingId === input.bookingId);
    if (!booking) {
      throw new ServiceError("Booking not found", 404, "NOT_FOUND");
    }
    if (
      !booking.assignedDriverId ||
      booking.assignedDriverId !== driverActor.driverId
    ) {
      throw new ServiceError(
        "You cannot update a trip that is not assigned to you",
        403,
        "NOT_ASSIGNED_DRIVER"
      );
    }

    const driver = db.drivers.find((d) => d.driverId === driverActor.driverId);
    if (!driver) {
      throw new ServiceError("Driver profile not found", 404, "NOT_FOUND");
    }

    const targetStatusMap: Record<typeof input.action, BookingStatus> = {
      EN_ROUTE: "DRIVER_EN_ROUTE",
      ARRIVED: "DRIVER_ARRIVED",
      START_TRIP: "TRIP_STARTED",
      IN_PROGRESS: "TRIP_IN_PROGRESS",
      COMPLETE_TRIP: "TRIP_COMPLETED",
    };
    const nextBookingStatus = targetStatusMap[input.action];

    const check = canTransitionBookingStatus(
      booking.status,
      nextBookingStatus,
      "DRIVER"
    );
    if (!check.allowed) {
      throw new ServiceError(
        check.reason || `Cannot perform ${input.action} from ${booking.status}`,
        400,
        "INVALID_TRIP_TRANSITION"
      );
    }

    if (input.action === "START_TRIP") {
      if (!input.otp || input.otp.trim() !== booking.pickupOtp) {
        throw new ServiceError(
          "Valid 4-digit customer pickup OTP is required to start trip",
          400,
          "INVALID_PICKUP_OTP"
        );
      }
    }

    const now = new Date().toISOString();
    let trip = db.trips.find((t) => t.bookingId === booking.bookingId);
    if (!trip) {
      trip = {
        tripId: generatePermanentId("TRP"),
        bookingId: booking.bookingId,
        bookingNumber: booking.bookingNumber,
        driverId: driver.driverId,
        customerId: booking.customerId,
        status: "EN_ROUTE",
      };
      db.trips.unshift(trip);
    }

    if (input.action === "EN_ROUTE") {
      trip.enRouteAt = now;
      trip.status = "EN_ROUTE";
      driver.availabilityStatus = "ASSIGNED";
    } else if (input.action === "ARRIVED") {
      trip.arrivedAt = now;
      trip.status = "ARRIVED";
    } else if (input.action === "START_TRIP") {
      trip.otpVerifiedAt = now;
      trip.startedAt = now;
      trip.startLocation = input.locationText || booking.pickupAddress;
      trip.status = "STARTED";
      driver.availabilityStatus = "ON_TRIP";
    } else if (input.action === "IN_PROGRESS") {
      trip.status = "IN_PROGRESS";
    } else if (input.action === "COMPLETE_TRIP") {
      if (!trip.startedAt) {
        throw new ServiceError(
          "Cannot complete a trip before it has started",
          400,
          "TRIP_NOT_STARTED"
        );
      }
      trip.completedAt = now;
      trip.endLocation = input.locationText || booking.dropAddress;
      trip.actualDistanceKm =
        input.actualDistanceKm ?? booking.estimatedDistanceKm;
      const startMs = new Date(trip.startedAt).getTime();
      trip.actualDurationMinutes = Math.max(
        1,
        Math.round((Date.now() - startMs) / 60000)
      );
      trip.status = "COMPLETED";
      trip.notes = input.notes;

      driver.availabilityStatus = "AVAILABLE";
      driver.totalTrips += 1;
    }

    driver.updatedAt = now;

    booking.status = nextBookingStatus;
    booking.updatedAt = now;
    booking.statusHistory.push({
      status: nextBookingStatus,
      changedAt: now,
      changedByUserId: driverActor.userId,
      changedByRole: "DRIVER",
      note: input.notes,
    });

    // When trip completes, transition to PAYMENT_PENDING & generate driver earning + payment record
    if (nextBookingStatus === "TRIP_COMPLETED") {
      booking.status = "PAYMENT_PENDING";
      booking.paymentStatus = "PENDING";
      booking.statusHistory.push({
        status: "PAYMENT_PENDING",
        changedAt: now,
        changedByUserId: "SYSTEM",
        changedByRole: "SYSTEM",
        note: "Awaiting customer payment settlement",
      });

      if (!db.payments.some((p) => p.bookingId === booking.bookingId)) {
        db.payments.unshift({
          paymentId: generatePermanentId("PAY"),
          bookingId: booking.bookingId,
          bookingNumber: booking.bookingNumber,
          customerId: booking.customerId,
          customerName: booking.customerName,
          amount: booking.fareBreakdown.grossTotal,
          method: "UPI",
          status: "PENDING",
          createdAt: now,
          updatedAt: now,
        });
      }

      if (!db.driverEarnings.some((e) => e.bookingId === booking.bookingId)) {
        db.driverEarnings.unshift({
          earningId: generatePermanentId("ERN"),
          driverId: driver.driverId,
          driverName: driver.fullName,
          bookingId: booking.bookingId,
          bookingNumber: booking.bookingNumber,
          grossFare: booking.fareBreakdown.grossTotal,
          agencyCommission: booking.fareBreakdown.agencyCommission,
          netEarning: booking.fareBreakdown.driverEarning,
          paymentStatus: "PENDING",
          createdAt: now,
        });
      }
    }

    const customer = db.customers.find(
      (c) => c.customerId === booking.customerId
    );
    if (customer) {
      const notifMap: Record<typeof input.action, NotificationType> = {
        EN_ROUTE: "DRIVER_EN_ROUTE",
        ARRIVED: "DRIVER_ARRIVED",
        START_TRIP: "TRIP_STARTED",
        IN_PROGRESS: "TRIP_STARTED",
        COMPLETE_TRIP: "TRIP_COMPLETED",
      };
      this.pushNotification(
        customer.userId,
        "CUSTOMER",
        notifMap[input.action],
        `Trip ${booking.bookingNumber}: ${input.action.replace("_", " ")}`,
        `Driver ${driver.fullName} updated trip status to ${booking.status.replace(/_/g, " ")}.`,
        booking.bookingId
      );
    }

    return { booking, trip };
  }

  async getTrips(actor: SessionUser): Promise<TripRecord[]> {
    const db = getDemoDb();
    if (actor.role === "ADMIN") return [...db.trips];
    if (actor.role === "DRIVER") {
      return db.trips.filter((t) => t.driverId === actor.driverId);
    }
    if (actor.role === "CUSTOMER") {
      return db.trips.filter((t) => t.customerId === actor.customerId);
    }
    return [];
  }

  async getPayments(actor: SessionUser): Promise<PaymentRecord[]> {
    const db = getDemoDb();
    if (actor.role === "ADMIN") return [...db.payments];
    if (actor.role === "CUSTOMER") {
      return db.payments.filter((p) => p.customerId === actor.customerId);
    }
    throw new ServiceError("Forbidden", 403, "FORBIDDEN");
  }

  async recordOrUpdatePayment(
    actor: SessionUser,
    input: {
      bookingId: string;
      method: PaymentMethod;
      status: PaymentStatus;
      amount: number;
      transactionRef?: string;
    }
  ) {
    const db = getDemoDb();
    const booking = db.bookings.find((b) => b.bookingId === input.bookingId);
    if (!booking) {
      throw new ServiceError("Booking not found", 404, "NOT_FOUND");
    }

    if (actor.role === "CUSTOMER" && booking.customerId !== actor.customerId) {
      throw new ServiceError("Forbidden", 403, "FORBIDDEN");
    }
    if (actor.role === "DRIVER") {
      throw new ServiceError("Drivers cannot mutate payment status", 403, "FORBIDDEN");
    }

    if (actor.role === "CUSTOMER") {
      if (
        !["TRIP_COMPLETED", "PAYMENT_PENDING", "PAYMENT_COMPLETED"].includes(
          booking.status
        )
      ) {
        throw new ServiceError(
          "Payment can only be submitted after trip completion",
          400,
          "TRIP_NOT_COMPLETED"
        );
      }
      if (!["PENDING", "PAID"].includes(input.status)) {
        throw new ServiceError(
          "Customers cannot set refund or failed payment statuses",
          403,
          "FORBIDDEN"
        );
      }
      if (
        (input.method === "UPI" || input.method === "ONLINE") &&
        input.status === "PAID" &&
        !input.transactionRef?.trim()
      ) {
        throw new ServiceError(
          "Transaction reference is required for UPI or Online payments",
          400,
          "MISSING_TRANSACTION_REF"
        );
      }
    }

    // Customers selecting CASH record PENDING until Admin/Agency confirms cash handover
    const effectiveStatus: PaymentStatus =
      actor.role === "CUSTOMER" && input.method === "CASH"
        ? "PENDING"
        : input.status;

    // Never trust customer-supplied amount
    const settledAmount =
      actor.role === "ADMIN" ? input.amount : booking.fareBreakdown.grossTotal;

    const now = new Date().toISOString();
    let payment = db.payments.find((p) => p.bookingId === booking.bookingId);
    if (!payment) {
      payment = {
        paymentId: generatePermanentId("PAY"),
        bookingId: booking.bookingId,
        bookingNumber: booking.bookingNumber,
        customerId: booking.customerId,
        customerName: booking.customerName,
        amount: settledAmount,
        method: input.method,
        status: effectiveStatus,
        transactionRef: input.transactionRef,
        paidAt: effectiveStatus === "PAID" ? now : undefined,
        createdAt: now,
        updatedAt: now,
      };
      db.payments.unshift(payment);
    } else {
      payment.method = input.method;
      payment.status = effectiveStatus;
      payment.amount = settledAmount;
      payment.transactionRef = input.transactionRef || payment.transactionRef;
      if (effectiveStatus === "PAID") payment.paidAt = now;
      payment.updatedAt = now;
    }

    booking.paymentMethod = input.method;
    booking.paymentStatus = effectiveStatus;
    if (
      effectiveStatus === "PAID" &&
      (booking.status === "TRIP_COMPLETED" || booking.status === "PAYMENT_PENDING")
    ) {
      booking.status = "PAYMENT_COMPLETED";
      booking.statusHistory.push({
        status: "PAYMENT_COMPLETED",
        changedAt: now,
        changedByUserId: actor.userId,
        changedByRole: actor.role,
        note: `Paid ₹${settledAmount} via ${input.method}`,
      });
    }
    booking.updatedAt = now;

    if (actor.role === "ADMIN") {
      this.addAudit(
        actor,
        "UPDATE_PAYMENT",
        "Payment",
        payment.paymentId,
        undefined,
        `status=${effectiveStatus}, amount=${settledAmount}`
      );
    }

    return { payment, booking };
  }

  async getDriverEarnings(actor: SessionUser, driverId?: string) {
    const db = getDemoDb();
    if (actor.role === "ADMIN") {
      return driverId
        ? db.driverEarnings.filter((e) => e.driverId === driverId)
        : [...db.driverEarnings];
    }
    if (actor.role === "DRIVER") {
      return db.driverEarnings.filter((e) => e.driverId === actor.driverId);
    }
    throw new ServiceError("Forbidden", 403, "FORBIDDEN");
  }

  async getPayouts(actor: SessionUser, driverId?: string) {
    const db = getDemoDb();
    if (actor.role === "ADMIN") {
      return driverId
        ? db.driverPayouts.filter((p) => p.driverId === driverId)
        : [...db.driverPayouts];
    }
    if (actor.role === "DRIVER") {
      return db.driverPayouts.filter((p) => p.driverId === actor.driverId);
    }
    throw new ServiceError("Forbidden", 403, "FORBIDDEN");
  }

  async createOrApprovePayout(
    admin: SessionUser,
    driverId: string,
    payoutMethod: string,
    referenceNumber?: string
  ): Promise<DriverPayoutRecord> {
    if (admin.role !== "ADMIN") {
      throw new ServiceError("Admin access required", 403, "FORBIDDEN");
    }
    const db = getDemoDb();
    const driver = db.drivers.find((d) => d.driverId === driverId);
    if (!driver) {
      throw new ServiceError("Driver not found", 404, "NOT_FOUND");
    }
    const pendingEarnings = db.driverEarnings.filter(
      (e) => e.driverId === driverId && e.paymentStatus === "PENDING"
    );
    if (pendingEarnings.length === 0) {
      throw new ServiceError(
        "No pending earnings found for this driver",
        400,
        "NO_PENDING_EARNINGS"
      );
    }

    const now = new Date().toISOString();
    const totalAmount = pendingEarnings.reduce(
      (sum, item) => sum + item.netEarning,
      0
    );
    const payoutId = generatePermanentId("POU");

    const payout: DriverPayoutRecord = {
      payoutId,
      driverId,
      driverName: driver.fullName,
      totalAmount,
      earningIds: pendingEarnings.map((e) => e.earningId),
      status: "PAID",
      payoutMethod,
      referenceNumber: referenceNumber || `SETTLE-${Date.now().toString().slice(-6)}`,
      approvedBy: admin.userId,
      approvedAt: now,
      createdAt: now,
    };

    for (const earning of pendingEarnings) {
      earning.paymentStatus = "SETTLED";
      earning.payoutId = payoutId;
      earning.settlementDate = now;
    }

    db.driverPayouts.unshift(payout);

    this.addAudit(
      admin,
      "APPROVE_PAYOUT",
      "DriverPayout",
      payoutId,
      undefined,
      `driverId=${driverId}, totalAmount=${totalAmount}`
    );

    this.pushNotification(
      driver.userId,
      "DRIVER",
      "PAYMENT_REMINDER",
      `Payout Settled: ₹${totalAmount}`,
      `Your earnings payout (${payout.referenceNumber}) has been marked PAID via ${payoutMethod}.`
    );

    return payout;
  }

  async getPricingRules() {
    const db = getDemoDb();
    return [...db.pricingRules];
  }

  async updatePricingRule(admin: SessionUser, rule: PricingRuleRecord) {
    if (admin.role !== "ADMIN") {
      throw new ServiceError("Admin access required", 403, "FORBIDDEN");
    }
    const db = getDemoDb();
    const idx = db.pricingRules.findIndex((r) => r.ruleId === rule.ruleId);
    const updated = { ...rule, updatedAt: new Date().toISOString() };
    if (idx === -1) {
      db.pricingRules.push(updated);
    } else {
      db.pricingRules[idx] = updated;
    }
    this.addAudit(
      admin,
      "UPDATE_PRICING_RULE",
      "PricingRule",
      rule.ruleId,
      undefined,
      `baseFare=${rule.baseFare}, commission=${rule.commissionPercent}%`
    );
    return updated;
  }

  async getNotifications(actor: SessionUser) {
    const db = getDemoDb();
    return db.notifications.filter((n) => n.recipientUserId === actor.userId);
  }

  async markNotificationRead(actor: SessionUser, notificationId: string) {
    const db = getDemoDb();
    const notif = db.notifications.find(
      (n) =>
        n.notificationId === notificationId &&
        n.recipientUserId === actor.userId
    );
    if (!notif) {
      throw new ServiceError("Notification not found", 404, "NOT_FOUND");
    }
    notif.read = true;
    return notif;
  }

  async getSupportTickets(actor: SessionUser) {
    const db = getDemoDb();
    if (actor.role === "ADMIN") return [...db.supportTickets];
    return db.supportTickets.filter(
      (t) => t.createdByUserId === actor.userId
    );
  }

  async createSupportTicket(
    actor: SessionUser,
    input: {
      bookingId?: string;
      category: SupportTicketRecord["category"];
      subject: string;
      description: string;
      priority: SupportTicketRecord["priority"];
    }
  ) {
    const db = getDemoDb();
    const now = new Date().toISOString();
    const ticket: SupportTicketRecord = {
      ticketId: generatePermanentId("TCK"),
      ticketNumber: generateTicketNumber(db.ticketCounter++),
      createdByUserId: actor.userId,
      createdByRole: actor.role,
      createdByName: actor.fullName,
      bookingId: input.bookingId,
      category: input.category,
      subject: input.subject,
      description: input.description,
      status: "OPEN",
      priority: input.priority,
      messages: [
        {
          messageId: generatePermanentId("MSG"),
          senderUserId: actor.userId,
          senderRole: actor.role,
          senderName: actor.fullName,
          body: input.description,
          createdAt: now,
        },
      ],
      createdAt: now,
      updatedAt: now,
    };
    db.supportTickets.unshift(ticket);
    this.notifyAdmins(
      "SUPPORT_UPDATE",
      `New Support Ticket ${ticket.ticketNumber}`,
      `${actor.fullName} (${actor.role}): ${ticket.subject}`,
      ticket.bookingId
    );
    return ticket;
  }

  async replyOrUpdateSupportTicket(
    actor: SessionUser,
    ticketId: string,
    input: {
      message?: string;
      status?: SupportTicketStatus;
      resolutionNotes?: string;
    }
  ) {
    const db = getDemoDb();
    const ticket = db.supportTickets.find((t) => t.ticketId === ticketId);
    if (!ticket) {
      throw new ServiceError("Support ticket not found", 404, "NOT_FOUND");
    }
    if (actor.role !== "ADMIN" && ticket.createdByUserId !== actor.userId) {
      throw new ServiceError("Forbidden", 403, "FORBIDDEN");
    }

    const now = new Date().toISOString();
    if (input.message) {
      ticket.messages.push({
        messageId: generatePermanentId("MSG"),
        senderUserId: actor.userId,
        senderRole: actor.role,
        senderName: actor.fullName,
        body: input.message,
        createdAt: now,
      });
    }
    if (input.status) {
      if (actor.role !== "ADMIN" && input.status !== "CLOSED") {
        throw new ServiceError(
          "Only admins can transition ticket status",
          403,
          "FORBIDDEN"
        );
      }
      ticket.status = input.status;
    }
    if (input.resolutionNotes && actor.role === "ADMIN") {
      ticket.resolutionNotes = input.resolutionNotes;
    }
    ticket.updatedAt = now;

    if (actor.role === "ADMIN") {
      this.addAudit(
        actor,
        "UPDATE_SUPPORT_TICKET",
        "SupportTicket",
        ticketId,
        undefined,
        `status=${ticket.status}`
      );
      this.pushNotification(
        ticket.createdByUserId,
        ticket.createdByRole,
        "SUPPORT_UPDATE",
        `Support Update on ${ticket.ticketNumber}`,
        input.message || `Ticket status updated to ${ticket.status}.`,
        ticket.bookingId
      );
    }

    return ticket;
  }

  async getCustomers(admin: SessionUser) {
    if (admin.role !== "ADMIN") {
      throw new ServiceError("Admin access required", 403, "FORBIDDEN");
    }
    const db = getDemoDb();
    return [...db.customers];
  }

  async getServiceAreas() {
    const db = getDemoDb();
    return [...db.serviceAreas];
  }

  async toggleServiceArea(admin: SessionUser, areaId: string, active: boolean) {
    if (admin.role !== "ADMIN") {
      throw new ServiceError("Admin access required", 403, "FORBIDDEN");
    }
    const db = getDemoDb();
    const area = db.serviceAreas.find((a) => a.areaId === areaId);
    if (!area) {
      throw new ServiceError("Service area not found", 404, "NOT_FOUND");
    }
    area.active = active;
    this.addAudit(
      admin,
      "TOGGLE_SERVICE_AREA",
      "ServiceArea",
      areaId,
      undefined,
      `active=${active}`
    );
    return area;
  }

  async getAuditLogs(admin: SessionUser) {
    if (admin.role !== "ADMIN") {
      throw new ServiceError("Admin access required", 403, "FORBIDDEN");
    }
    const db = getDemoDb();
    return [...db.auditLogs];
  }

  async getAdminDashboard(admin: SessionUser): Promise<AdminDashboardData> {
    if (admin.role !== "ADMIN") {
      throw new ServiceError("Admin access required", 403, "FORBIDDEN");
    }
    const db = getDemoDb();
    const today = new Date().toISOString().slice(0, 10);

    const todaysBookings = db.bookings.filter(
      (b) => b.pickupDate === today || b.createdAt.slice(0, 10) === today
    ).length;

    const activeTrips = db.bookings.filter((b) =>
      [
        "DRIVER_EN_ROUTE",
        "DRIVER_ARRIVED",
        "TRIP_STARTED",
        "TRIP_IN_PROGRESS",
      ].includes(b.status)
    ).length;

    const pendingAssignments = db.bookings.filter((b) =>
      ["PENDING_ASSIGNMENT", "BOOKING_RECEIVED", "NO_DRIVER_AVAILABLE"].includes(
        b.status
      )
    ).length;

    const availableDrivers = db.drivers.filter(
      (d) =>
        d.registrationStatus === "APPROVED" &&
        d.availabilityStatus === "AVAILABLE" &&
        d.documentsValid
    );

    const completedTrips = db.bookings.filter((b) =>
      ["TRIP_COMPLETED", "PAYMENT_PENDING", "PAYMENT_COMPLETED"].includes(
        b.status
      )
    ).length;

    const totalRevenue = db.payments
      .filter((p) => p.status === "PAID")
      .reduce((sum, p) => sum + p.amount, 0);

    const agencyCommission = db.driverEarnings.reduce(
      (sum, e) => sum + e.agencyCommission,
      0
    );

    const pendingPayouts = db.driverEarnings
      .filter((e) => e.paymentStatus === "PENDING")
      .reduce((sum, e) => sum + e.netEarning, 0);

    const statusCounts = new Map<string, number>();
    const tripTypeCounts = new Map<string, number>();
    const dateGroups = new Map<string, { bookings: number; revenue: number }>();

    for (const b of db.bookings) {
      statusCounts.set(b.status, (statusCounts.get(b.status) || 0) + 1);
      tripTypeCounts.set(b.tripType, (tripTypeCounts.get(b.tripType) || 0) + 1);
      const day = b.pickupDate;
      const existing = dateGroups.get(day) || { bookings: 0, revenue: 0 };
      existing.bookings += 1;
      existing.revenue += b.fareBreakdown.grossTotal;
      dateGroups.set(day, existing);
    }

    return {
      kpis: {
        todaysBookings,
        activeTrips,
        pendingAssignments,
        availableDrivers: availableDrivers.length,
        completedTrips,
        totalRevenue,
        agencyCommission,
        pendingPayouts,
      },
      bookingsOverTime: Array.from(dateGroups.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([date, val]) => ({
          date,
          bookings: val.bookings,
          revenue: val.revenue,
        })),
      statusBreakdown: Array.from(statusCounts.entries()).map(
        ([status, count]) => ({ status, count })
      ),
      tripTypeBreakdown: Array.from(tripTypeCounts.entries()).map(
        ([tripType, count]) => ({ tripType, count })
      ),
      driverPerformance: db.drivers.map((d) => ({
        driverId: d.driverId,
        name: d.fullName,
        trips: d.totalTrips,
        rating: d.rating,
        acceptanceRate: d.acceptanceRate,
      })),
      recentBookings: db.bookings.slice(0, 8),
      availableDrivers,
      upcomingBookings: db.bookings
        .filter((b) =>
          [
            "PENDING_ASSIGNMENT",
            "DRIVER_ASSIGNED",
            "DRIVER_ACCEPTED",
          ].includes(b.status)
        )
        .slice(0, 6),
    };
  }

  private hydrateFleetUnit(loc: DriverLocationRecord): FleetUnitLocation {
    const db = getDemoDb();
    const driver = db.drivers.find((d) => d.driverId === loc.driverId);
    const activeBooking = db.bookings.find(
      (b) =>
        b.assignedDriverId === loc.driverId &&
        [
          "DRIVER_ASSIGNED",
          "DRIVER_ACCEPTED",
          "DRIVER_EN_ROUTE",
          "DRIVER_ARRIVED",
          "TRIP_STARTED",
          "TRIP_IN_PROGRESS",
        ].includes(b.status)
    );
    const radiusCheck = isWithinOperatingRadius(loc.latitude, loc.longitude);

    return {
      ...loc,
      driverName: driver?.fullName || loc.driverId,
      driverMobile: driver?.mobile || "",
      availabilityStatus: driver?.availabilityStatus || "AVAILABLE",
      vehicleLabel: driver?.vehicleCategories.join(" / ") || "SEDAN",
      distanceFromHubKm: radiusCheck.distanceKm,
      withinOperatingRadius: radiusCheck.within,
      activeBookingNumber: activeBooking?.bookingNumber,
      activeBookingStatus: activeBooking?.status,
      pickupAddress: activeBooking?.pickupAddress,
      dropAddress: activeBooking?.dropAddress,
      pickupLatitude: activeBooking?.pickupLatitude,
      pickupLongitude: activeBooking?.pickupLongitude,
      dropLatitude: activeBooking?.dropLatitude,
      dropLongitude: activeBooking?.dropLongitude,
    };
  }

  async getFleetLocations(
    actor: SessionUser,
    bookingId?: string
  ): Promise<FleetUnitLocation[]> {
    const db = getDemoDb();

    if (actor.role === "ADMIN") {
      return db.driverLocations.map((loc) => this.hydrateFleetUnit(loc));
    }

    if (actor.role === "DRIVER" && actor.driverId) {
      const own = db.driverLocations.filter(
        (loc) => loc.driverId === actor.driverId
      );
      if (own.length === 0) {
        const created: DriverLocationRecord = {
          locationId: generatePermanentId("LOCGPS"),
          driverId: actor.driverId,
          unitCode: `V-${db.driverLocations.length + 1}`,
          latitude: OPERATING_HUB.centerLat,
          longitude: OPERATING_HUB.centerLon,
          speedKmh: 0,
          heading: 0,
          recordedAt: new Date().toISOString(),
        };
        db.driverLocations.push(created);
        return [this.hydrateFleetUnit(created)];
      }
      return own.map((loc) => this.hydrateFleetUnit(loc));
    }

    if (actor.role === "CUSTOMER" && actor.customerId) {
      const customerBookings = db.bookings.filter(
        (b) =>
          b.customerId === actor.customerId &&
          (!bookingId || b.bookingId === bookingId) &&
          b.assignedDriverId &&
          [
            "DRIVER_ASSIGNED",
            "DRIVER_ACCEPTED",
            "DRIVER_EN_ROUTE",
            "DRIVER_ARRIVED",
            "TRIP_STARTED",
            "TRIP_IN_PROGRESS",
          ].includes(b.status)
      );
      const driverIds = new Set(
        customerBookings.map((b) => b.assignedDriverId).filter(Boolean)
      );
      return db.driverLocations
        .filter((loc) => driverIds.has(loc.driverId))
        .map((loc) => this.hydrateFleetUnit(loc));
    }

    return [];
  }

  async updateDriverLocation(
    actor: SessionUser,
    input: {
      driverId?: string;
      bookingId?: string;
      latitude: number;
      longitude: number;
      speedKmh?: number;
      heading?: number;
    }
  ): Promise<DriverLocationRecord> {
    if (actor.role !== "DRIVER" && actor.role !== "ADMIN") {
      throw new ServiceError("Only drivers or admins can update GPS", 403, "FORBIDDEN");
    }

    const db = getDemoDb();
    const targetDriverId =
      actor.role === "DRIVER" ? actor.driverId : input.driverId;
    if (!targetDriverId) {
      throw new ServiceError("Driver ID is required", 400, "VALIDATION_ERROR");
    }

    const now = new Date().toISOString();
    const existing = db.driverLocations.find(
      (loc) => loc.driverId === targetDriverId
    );
    if (existing) {
      existing.latitude = input.latitude;
      existing.longitude = input.longitude;
      existing.bookingId = input.bookingId ?? existing.bookingId;
      existing.speedKmh = input.speedKmh ?? existing.speedKmh;
      existing.heading = input.heading ?? existing.heading;
      existing.recordedAt = now;
      return { ...existing };
    }

    const created: DriverLocationRecord = {
      locationId: generatePermanentId("LOCGPS"),
      driverId: targetDriverId,
      unitCode: `V-${String(db.driverLocations.length + 1).padStart(2, "0")}`,
      bookingId: input.bookingId,
      latitude: input.latitude,
      longitude: input.longitude,
      speedKmh: input.speedKmh ?? 25,
      heading: input.heading ?? 0,
      recordedAt: now,
    };
    db.driverLocations.push(created);
    return { ...created };
  }

  async stepDemoFleetLocations(
    actor: SessionUser
  ): Promise<FleetUnitLocation[]> {
    if (actor.role !== "ADMIN" && actor.role !== "DRIVER" && actor.role !== "CUSTOMER") {
      throw new ServiceError("Forbidden", 403, "FORBIDDEN");
    }
    const db = getDemoDb();
    const now = new Date().toISOString();

    // Scope GPS simulation so customers/drivers only advance their own active units
    const allowedDriverIds =
      actor.role === "ADMIN"
        ? null
        : actor.role === "DRIVER"
          ? new Set(actor.driverId ? [actor.driverId] : [])
          : new Set(
              db.bookings
                .filter(
                  (b) =>
                    b.customerId === actor.customerId &&
                    b.assignedDriverId &&
                    [
                      "DRIVER_ASSIGNED",
                      "DRIVER_ACCEPTED",
                      "DRIVER_EN_ROUTE",
                      "DRIVER_ARRIVED",
                      "TRIP_STARTED",
                      "TRIP_IN_PROGRESS",
                    ].includes(b.status)
                )
                .map((b) => b.assignedDriverId!)
            );

    for (const loc of db.driverLocations) {
      if (allowedDriverIds && !allowedDriverIds.has(loc.driverId)) {
        continue;
      }
      const booking = db.bookings.find(
        (b) =>
          b.assignedDriverId === loc.driverId &&
          [
            "DRIVER_EN_ROUTE",
            "DRIVER_ARRIVED",
            "TRIP_STARTED",
            "TRIP_IN_PROGRESS",
          ].includes(b.status)
      );

      if (
        booking &&
        ["TRIP_STARTED", "TRIP_IN_PROGRESS"].includes(booking.status) &&
        booking.dropLatitude !== undefined &&
        booking.dropLongitude !== undefined
      ) {
        const dLat = booking.dropLatitude - loc.latitude;
        const dLon = booking.dropLongitude - loc.longitude;
        const dist = Math.hypot(dLat, dLon);
        if (dist < 0.004 && booking.pickupLatitude && booking.pickupLongitude) {
          // Loop demo trip smoothly back to pickup quarter-point for continuous live visual
          loc.latitude =
            booking.pickupLatitude +
            (booking.dropLatitude - booking.pickupLatitude) * 0.25;
          loc.longitude =
            booking.pickupLongitude +
            (booking.dropLongitude - booking.pickupLongitude) * 0.25;
        } else if (dist > 0) {
          const step = 0.0045;
          loc.heading = Math.round(
            bearingDegrees(
              loc.latitude,
              loc.longitude,
              booking.dropLatitude,
              booking.dropLongitude
            )
          );
          loc.latitude += (dLat / dist) * step;
          loc.longitude += (dLon / dist) * step;
        }
        loc.speedKmh = 42 + Math.round(Math.random() * 14);
        loc.recordedAt = now;
        continue;
      }

      if (
        booking &&
        booking.status === "DRIVER_EN_ROUTE" &&
        booking.pickupLatitude !== undefined &&
        booking.pickupLongitude !== undefined
      ) {
        const dLat = booking.pickupLatitude - loc.latitude;
        const dLon = booking.pickupLongitude - loc.longitude;
        const dist = Math.hypot(dLat, dLon);
        if (dist > 0.003) {
          const step = 0.0038;
          loc.heading = Math.round(
            bearingDegrees(
              loc.latitude,
              loc.longitude,
              booking.pickupLatitude,
              booking.pickupLongitude
            )
          );
          loc.latitude += (dLat / dist) * step;
          loc.longitude += (dLon / dist) * step;
        }
        loc.speedKmh = 34 + Math.round(Math.random() * 10);
        loc.recordedAt = now;
        continue;
      }

      // Patrol smoothly inside the configured 100 km operating radius
      const rad = ((loc.heading || 0) * Math.PI) / 180;
      const stepDeg = 0.0075;
      const nextLat = loc.latitude + Math.cos(rad) * stepDeg;
      const nextLon = loc.longitude + Math.sin(rad) * stepDeg;
      const check = isWithinOperatingRadius(nextLat, nextLon);
      const softLimitKm = OPERATING_HUB.operatingRadiusKm * 0.92;
      if (!check.within || check.distanceKm > softLimitKm) {
        loc.heading = (loc.heading + 135) % 360;
        const clamped = clampToOperatingRadius(
          nextLat,
          nextLon,
          OPERATING_HUB.operatingRadiusKm * 0.9
        );
        loc.latitude = clamped.lat;
        loc.longitude = clamped.lon;
      } else {
        loc.latitude = nextLat;
        loc.longitude = nextLon;
        loc.heading = (loc.heading + 10) % 360;
      }
      loc.speedKmh = loc.speedKmh === 0 ? 0 : 24 + Math.round(Math.random() * 18);
      loc.recordedAt = now;
    }

    return this.getFleetLocations(actor);
  }

  async rateBooking(
    customer: SessionUser,
    input: { bookingId: string; score: number; feedback?: string }
  ): Promise<BookingRecord> {
    if (customer.role !== "CUSTOMER" && customer.role !== "ADMIN") {
      throw new ServiceError("Only customers can submit trip ratings", 403, "FORBIDDEN");
    }
    const db = getDemoDb();
    const booking = db.bookings.find((b) => b.bookingId === input.bookingId);
    if (!booking) {
      throw new ServiceError("Booking not found", 404, "NOT_FOUND");
    }
    if (customer.role === "CUSTOMER" && booking.customerId !== customer.customerId) {
      throw new ServiceError("Forbidden", 403, "FORBIDDEN");
    }
    if (
      !["TRIP_COMPLETED", "PAYMENT_PENDING", "PAYMENT_COMPLETED"].includes(
        booking.status
      )
    ) {
      throw new ServiceError(
        "Ratings can only be submitted after trip completion",
        400,
        "TRIP_NOT_COMPLETED"
      );
    }
    if (booking.customerRating !== undefined) {
      throw new ServiceError(
        "You have already rated this trip",
        409,
        "ALREADY_RATED"
      );
    }

    const now = new Date().toISOString();
    booking.customerRating = input.score;
    booking.customerFeedback = input.feedback?.trim() || undefined;
    booking.updatedAt = now;

    if (booking.assignedDriverId) {
      const driver = db.drivers.find(
        (d) => d.driverId === booking.assignedDriverId
      );
      if (driver) {
        const trips = Math.max(1, driver.totalTrips);
        const currentTotal = driver.rating > 0 ? driver.rating * Math.min(trips, 10) : 0;
        const denom = driver.rating > 0 ? Math.min(trips, 10) + 1 : 1;
        driver.rating = Number(((currentTotal + input.score) / denom).toFixed(2));
        driver.updatedAt = now;
      }
    }

    return booking;
  }
}
