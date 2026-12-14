import {
  AuditLogRecord,
  BookingAssignmentRecord,
  BookingRecord,
  CustomerRecord,
  DriverDocumentRecord,
  DriverEarningRecord,
  DriverLocationRecord,
  DriverPayoutRecord,
  DriverRecord,
  DriverRegistrationStatus,
  DriverAvailabilityStatus,
  EligibleDriverCandidate,
  FleetUnitLocation,
  NotificationRecord,
  PaymentMethod,
  PaymentRecord,
  PaymentStatus,
  PricingRuleRecord,
  ServiceAreaRecord,
  SessionUser,
  SupportTicketRecord,
  SupportTicketStatus,
  TripRecord,
  UserRecord,
  UserRole,
} from "@/lib/domain/types";

export interface RegisterCustomerInput {
  fullName: string;
  mobile: string;
  email: string;
  city: string;
  password: string;
}

export interface RegisterDriverInput {
  fullName: string;
  mobile: string;
  email: string;
  password: string;
  dateOfBirth: string;
  address: string;
  city: string;
  experienceYears: number;
  licenceNumber: string;
  licenceExpiryDate: string;
  manualTransmission: boolean;
  automaticTransmission: boolean;
  vehicleCategories: DriverRecord["vehicleCategories"];
  languages: string[];
  emergencyContactName: string;
  emergencyContactPhone: string;
  serviceAreas: string[];
  documents: {
    profilePhotoName: string;
    licenceFrontName: string;
    licenceBackName: string;
    addressProofName: string;
    otherDocumentName?: string;
  };
}

export interface CreateBookingInput {
  customerName: string;
  customerMobile: string;
  customerEmail: string;
  pickupAddress: string;
  pickupLandmark?: string;
  pickupLatitude?: number;
  pickupLongitude?: number;
  pickupDate: string;
  pickupTime: string;
  dropAddress: string;
  dropLandmark?: string;
  dropLatitude?: number;
  dropLongitude?: number;
  tripType: BookingRecord["tripType"];
  vehicleCategory: BookingRecord["vehicleCategory"];
  transmissionType: BookingRecord["transmissionType"];
  estimatedHours: number;
  estimatedDistanceKm: number;
  passengers: number;
  extraStops: string[];
  specialInstructions?: string;
  serviceCity: string;
}

export interface AdminDashboardData {
  kpis: {
    todaysBookings: number;
    activeTrips: number;
    pendingAssignments: number;
    availableDrivers: number;
    completedTrips: number;
    totalRevenue: number;
    agencyCommission: number;
    pendingPayouts: number;
  };
  bookingsOverTime: Array<{ date: string; bookings: number; revenue: number }>;
  statusBreakdown: Array<{ status: string; count: number }>;
  tripTypeBreakdown: Array<{ tripType: string; count: number }>;
  driverPerformance: Array<{
    driverId: string;
    name: string;
    trips: number;
    rating: number;
    acceptanceRate: number;
  }>;
  recentBookings: BookingRecord[];
  availableDrivers: DriverRecord[];
  upcomingBookings: BookingRecord[];
}

export interface AgencyBackendProvider {
  readonly mode: "demo" | "live";

  // Authentication & Users
  authenticateUser(identifier: string, password: string): Promise<SessionUser>;
  registerCustomer(input: RegisterCustomerInput): Promise<SessionUser>;
  registerDriver(input: RegisterDriverInput): Promise<{
    user: SessionUser;
    driver: DriverRecord;
  }>;
  getUserById(userId: string): Promise<UserRecord | null>;
  getCustomerProfile(customerId: string): Promise<CustomerRecord | null>;
  updateCustomerProfile(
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
  ): Promise<CustomerRecord>;

  // Bookings
  createBooking(
    actor: SessionUser,
    input: CreateBookingInput
  ): Promise<BookingRecord>;
  getBookings(actor: SessionUser): Promise<BookingRecord[]>;
  getBookingById(
    actor: SessionUser,
    bookingId: string
  ): Promise<BookingRecord | null>;
  cancelBooking(
    actor: SessionUser,
    bookingId: string,
    reason: string
  ): Promise<BookingRecord>;

  // Drivers & Verification
  getDrivers(actor: SessionUser): Promise<DriverRecord[]>;
  getDriverById(
    actor: SessionUser,
    driverId: string
  ): Promise<{
    driver: DriverRecord;
    documents: DriverDocumentRecord[];
    assignments: BookingAssignmentRecord[];
    trips: TripRecord[];
    earnings: DriverEarningRecord[];
  } | null>;
  updateDriverRegistrationStatus(
    admin: SessionUser,
    driverId: string,
    status: DriverRegistrationStatus,
    notes?: string
  ): Promise<DriverRecord>;
  updateDriverAvailability(
    actor: SessionUser,
    driverId: string,
    availability: DriverAvailabilityStatus
  ): Promise<DriverRecord>;
  updateDriverProfile(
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
  ): Promise<DriverRecord>;
  reviewDriverDocument(
    admin: SessionUser,
    documentId: string,
    verificationStatus: "VERIFIED" | "REJECTED",
    rejectionReason?: string
  ): Promise<DriverDocumentRecord>;

  // Dispatch & Assignments
  getEligibleDrivers(
    admin: SessionUser,
    bookingId: string
  ): Promise<EligibleDriverCandidate[]>;
  assignDriver(
    admin: SessionUser,
    bookingId: string,
    driverId: string,
    notes?: string
  ): Promise<{ booking: BookingRecord; assignment: BookingAssignmentRecord }>;
  reassignDriver(
    admin: SessionUser,
    bookingId: string,
    newDriverId: string,
    notes?: string
  ): Promise<{ booking: BookingRecord; assignment: BookingAssignmentRecord }>;
  getDriverAssignments(driverId: string): Promise<BookingAssignmentRecord[]>;
  getAssignmentHistory(
    actor: SessionUser,
    bookingId?: string
  ): Promise<BookingAssignmentRecord[]>;
  acceptAssignment(
    driverActor: SessionUser,
    assignmentId: string
  ): Promise<{ booking: BookingRecord; assignment: BookingAssignmentRecord }>;
  rejectAssignment(
    driverActor: SessionUser,
    assignmentId: string,
    reason: string,
    notes?: string
  ): Promise<{ booking: BookingRecord; assignment: BookingAssignmentRecord }>;

  // Trips
  performTripAction(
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
  ): Promise<{ booking: BookingRecord; trip: TripRecord }>;
  getTrips(actor: SessionUser): Promise<TripRecord[]>;

  // Finance: Payments, Earnings, Payouts, Pricing
  getPayments(actor: SessionUser): Promise<PaymentRecord[]>;
  recordOrUpdatePayment(
    actor: SessionUser,
    input: {
      bookingId: string;
      method: PaymentMethod;
      status: PaymentStatus;
      amount: number;
      transactionRef?: string;
    }
  ): Promise<{ payment: PaymentRecord; booking: BookingRecord }>;
  getDriverEarnings(
    actor: SessionUser,
    driverId?: string
  ): Promise<DriverEarningRecord[]>;
  getPayouts(
    actor: SessionUser,
    driverId?: string
  ): Promise<DriverPayoutRecord[]>;
  createOrApprovePayout(
    admin: SessionUser,
    driverId: string,
    payoutMethod: string,
    referenceNumber?: string
  ): Promise<DriverPayoutRecord>;
  getPricingRules(): Promise<PricingRuleRecord[]>;
  updatePricingRule(
    admin: SessionUser,
    rule: PricingRuleRecord
  ): Promise<PricingRuleRecord>;

  // Notifications
  getNotifications(actor: SessionUser): Promise<NotificationRecord[]>;
  markNotificationRead(
    actor: SessionUser,
    notificationId: string
  ): Promise<NotificationRecord>;

  // Support
  getSupportTickets(actor: SessionUser): Promise<SupportTicketRecord[]>;
  createSupportTicket(
    actor: SessionUser,
    input: {
      bookingId?: string;
      category: SupportTicketRecord["category"];
      subject: string;
      description: string;
      priority: SupportTicketRecord["priority"];
    }
  ): Promise<SupportTicketRecord>;
  replyOrUpdateSupportTicket(
    actor: SessionUser,
    ticketId: string,
    input: {
      message?: string;
      status?: SupportTicketStatus;
      resolutionNotes?: string;
    }
  ): Promise<SupportTicketRecord>;

  // Admin: Customers, Service Areas, Audit Logs, Dashboard
  getCustomers(admin: SessionUser): Promise<CustomerRecord[]>;
  getServiceAreas(): Promise<ServiceAreaRecord[]>;
  toggleServiceArea(
    admin: SessionUser,
    areaId: string,
    active: boolean
  ): Promise<ServiceAreaRecord>;
  getAuditLogs(admin: SessionUser): Promise<AuditLogRecord[]>;
  getAdminDashboard(admin: SessionUser): Promise<AdminDashboardData>;

  // Live Fleet GPS & Offline Radius Tracking
  getFleetLocations(
    actor: SessionUser,
    bookingId?: string
  ): Promise<FleetUnitLocation[]>;
  updateDriverLocation(
    actor: SessionUser,
    input: {
      driverId?: string;
      bookingId?: string;
      latitude: number;
      longitude: number;
      speedKmh?: number;
      heading?: number;
    }
  ): Promise<DriverLocationRecord>;
  stepDemoFleetLocations(admin: SessionUser): Promise<FleetUnitLocation[]>;
  rateBooking(
    customer: SessionUser,
    input: { bookingId: string; score: number; feedback?: string }
  ): Promise<BookingRecord>;
}

export class ServiceError extends Error {
  statusCode: number;
  code: string;
  constructor(message: string, statusCode = 400, code = "BAD_REQUEST") {
    super(message);
    this.name = "ServiceError";
    this.statusCode = statusCode;
    this.code = code;
  }
}

export function isRoleAllowed(
  actor: SessionUser,
  roles: UserRole[]
): boolean {
  return roles.includes(actor.role);
}
