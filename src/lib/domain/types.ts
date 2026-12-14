export type UserRole = "CUSTOMER" | "DRIVER" | "ADMIN";

export type TripType = "ONE_WAY" | "ROUND_TRIP" | "HOURLY" | "OUTSTATION";

export type VehicleCategory =
  | "HATCHBACK"
  | "SEDAN"
  | "SUV"
  | "LUXURY"
  | "MPV";

export type TransmissionType = "MANUAL" | "AUTOMATIC";

export type BookingStatus =
  | "DRAFT"
  | "PENDING_VERIFICATION"
  | "BOOKING_RECEIVED"
  | "PENDING_ASSIGNMENT"
  | "DRIVER_ASSIGNED"
  | "DRIVER_ACCEPTED"
  | "DRIVER_EN_ROUTE"
  | "DRIVER_ARRIVED"
  | "TRIP_STARTED"
  | "TRIP_IN_PROGRESS"
  | "TRIP_COMPLETED"
  | "PAYMENT_PENDING"
  | "PAYMENT_COMPLETED"
  | "CANCELLED_BY_CUSTOMER"
  | "CANCELLED_BY_DRIVER"
  | "CANCELLED_BY_ADMIN"
  | "NO_DRIVER_AVAILABLE";

export type DriverRegistrationStatus =
  | "REGISTERED"
  | "PROFILE_INCOMPLETE"
  | "DOCUMENTS_PENDING"
  | "UNDER_REVIEW"
  | "APPROVED"
  | "REJECTED"
  | "SUSPENDED"
  | "INACTIVE";

export type DriverAvailabilityStatus =
  | "OFFLINE"
  | "AVAILABLE"
  | "RESERVED"
  | "ASSIGNED"
  | "ON_TRIP"
  | "SUSPENDED";

export type AssignmentStatus =
  | "PENDING_RESPONSE"
  | "ACCEPTED"
  | "REJECTED"
  | "REASSIGNED"
  | "CANCELLED"
  | "EXPIRED";

export type PaymentMethod = "CASH" | "UPI" | "ONLINE" | "OTHER";

export type PaymentStatus =
  | "UNPAID"
  | "PENDING"
  | "PAID"
  | "FAILED"
  | "PARTIALLY_PAID"
  | "REFUNDED";

export type SupportCategory =
  | "BOOKING_ISSUE"
  | "DRIVER_ISSUE"
  | "PAYMENT_ISSUE"
  | "SAFETY_ISSUE"
  | "TECHNICAL_ISSUE"
  | "OTHER";

export type SupportTicketStatus =
  | "OPEN"
  | "IN_PROGRESS"
  | "WAITING_FOR_CUSTOMER"
  | "RESOLVED"
  | "CLOSED";

export type NotificationType =
  | "BOOKING_CONFIRMATION"
  | "DRIVER_ASSIGNED"
  | "DRIVER_ACCEPTED"
  | "DRIVER_REJECTED"
  | "DRIVER_EN_ROUTE"
  | "DRIVER_ARRIVED"
  | "TRIP_STARTED"
  | "TRIP_COMPLETED"
  | "PAYMENT_REMINDER"
  | "CANCELLATION"
  | "SUPPORT_UPDATE";

export interface SessionUser {
  userId: string;
  role: UserRole;
  fullName: string;
  email: string;
  mobile: string;
  customerId?: string;
  driverId?: string;
}

export interface UserRecord {
  userId: string;
  role: UserRole;
  fullName: string;
  mobile: string;
  email: string;
  passwordHash: string;
  passwordSalt: string;
  accountStatus: "ACTIVE" | "SUSPENDED" | "PENDING";
  createdAt: string;
  updatedAt: string;
  lastLoginAt?: string;
}

export interface SavedLocation {
  id: string;
  label: string;
  address: string;
  landmark?: string;
  latitude?: number;
  longitude?: number;
}

export interface CustomerRecord {
  customerId: string;
  userId: string;
  fullName: string;
  mobile: string;
  email: string;
  city: string;
  defaultVehicleCategory?: VehicleCategory;
  defaultTransmission?: TransmissionType;
  savedLocations: SavedLocation[];
  totalBookings: number;
  createdAt: string;
  updatedAt: string;
}

export interface DriverDocumentRecord {
  documentId: string;
  driverId: string;
  documentType:
    | "PROFILE_PHOTO"
    | "LICENCE_FRONT"
    | "LICENCE_BACK"
    | "ADDRESS_PROOF"
    | "POLICE_VERIFICATION"
    | "OTHER";
  fileName: string;
  driveFileId: string;
  restrictedAccessNote: string;
  verificationStatus: "PENDING" | "VERIFIED" | "REJECTED";
  uploadedAt: string;
  reviewedBy?: string;
  reviewedAt?: string;
  rejectionReason?: string;
}

export interface DriverSkillRecord {
  skillId: string;
  driverId: string;
  vehicleCategories: VehicleCategory[];
  manualTransmission: boolean;
  automaticTransmission: boolean;
  luxuryCarCertified: boolean;
  outstationExperienced: boolean;
  nightDrivingCertified: boolean;
  languages: string[];
  serviceAreas: string[];
}

export interface DriverRecord {
  driverId: string;
  userId: string;
  fullName: string;
  mobile: string;
  email: string;
  dateOfBirth: string;
  address: string;
  city: string;
  experienceYears: number;
  licenceNumber: string;
  licenceExpiryDate: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  registrationStatus: DriverRegistrationStatus;
  availabilityStatus: DriverAvailabilityStatus;
  rating: number;
  totalTrips: number;
  acceptanceRate: number;
  serviceAreas: string[];
  languages: string[];
  manualTransmission: boolean;
  automaticTransmission: boolean;
  vehicleCategories: VehicleCategory[];
  documentsValid: boolean;
  joinedAt: string;
  updatedAt: string;
  verificationNotes?: string;
}

export interface FareBreakdown {
  baseFare: number;
  distanceCharge: number;
  durationCharge: number;
  hourlyCharge: number;
  waitingCharges: number;
  nightCharges: number;
  outstationCharges: number;
  driverAllowance: number;
  extraStopsCharge: number;
  cancellationFee: number;
  discount: number;
  taxes: number;
  convenienceFee: number;
  grossTotal: number;
  commissionRatePercent: number;
  agencyCommission: number;
  driverEarning: number;
  currency: string;
}

export interface BookingStatusHistoryEntry {
  status: BookingStatus;
  changedAt: string;
  changedByUserId: string;
  changedByRole: UserRole | "SYSTEM";
  note?: string;
}

export interface BookingRecord {
  bookingId: string;
  bookingNumber: string;
  customerId: string;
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
  tripType: TripType;
  vehicleCategory: VehicleCategory;
  transmissionType: TransmissionType;
  estimatedHours: number;
  estimatedDistanceKm: number;
  passengers: number;
  extraStops: string[];
  specialInstructions?: string;
  serviceCity: string;
  status: BookingStatus;
  statusHistory: BookingStatusHistoryEntry[];
  assignedDriverId?: string;
  assignedDriverName?: string;
  assignedDriverMobile?: string;
  pickupOtp: string;
  fareBreakdown: FareBreakdown;
  paymentStatus: PaymentStatus;
  paymentMethod?: PaymentMethod;
  cancellationReason?: string;
  cancelledBy?: UserRole;
  customerRating?: number;
  customerFeedback?: string;
  createdAt: string;
  updatedAt: string;
}

export interface BookingAssignmentRecord {
  assignmentId: string;
  bookingId: string;
  bookingNumber: string;
  driverId: string;
  driverName: string;
  assignedByUserId: string;
  status: AssignmentStatus;
  assignedAt: string;
  respondedAt?: string;
  rejectionReason?: string;
  notes?: string;
}

export interface TripRecord {
  tripId: string;
  bookingId: string;
  bookingNumber: string;
  driverId: string;
  customerId: string;
  enRouteAt?: string;
  arrivedAt?: string;
  otpVerifiedAt?: string;
  startedAt?: string;
  completedAt?: string;
  startLocation?: string;
  endLocation?: string;
  actualDurationMinutes?: number;
  actualDistanceKm?: number;
  status:
    | "EN_ROUTE"
    | "ARRIVED"
    | "STARTED"
    | "IN_PROGRESS"
    | "COMPLETED"
    | "CANCELLED";
  notes?: string;
}

export interface PaymentRecord {
  paymentId: string;
  bookingId: string;
  bookingNumber: string;
  customerId: string;
  customerName: string;
  amount: number;
  method: PaymentMethod;
  status: PaymentStatus;
  transactionRef?: string;
  paidAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DriverEarningRecord {
  earningId: string;
  driverId: string;
  driverName: string;
  bookingId: string;
  bookingNumber: string;
  grossFare: number;
  agencyCommission: number;
  netEarning: number;
  paymentStatus: "PENDING" | "PROCESSING" | "SETTLED" | "ON_HOLD";
  payoutId?: string;
  settlementDate?: string;
  createdAt: string;
}

export interface DriverPayoutRecord {
  payoutId: string;
  driverId: string;
  driverName: string;
  totalAmount: number;
  earningIds: string[];
  status: "REQUESTED" | "APPROVED" | "PAID" | "REJECTED";
  payoutMethod: string;
  referenceNumber?: string;
  approvedBy?: string;
  approvedAt?: string;
  createdAt: string;
}

export interface PricingRuleRecord {
  ruleId: string;
  name: string;
  tripType: TripType;
  vehicleCategory: VehicleCategory;
  baseFare: number;
  perHourRate: number;
  perKmRate: number;
  includedHours: number;
  includedKm: number;
  nightChargeFlat: number;
  outstationPerDayAllowance: number;
  extraStopCharge: number;
  waitingChargePer15Min: number;
  taxPercent: number;
  convenienceFee: number;
  commissionPercent: number;
  cancellationFeeBeforeAssign: number;
  cancellationFeeAfterAssign: number;
  cancellationFeeEnRoute: number;
  cancellationFeeArrived: number;
  active: boolean;
  updatedAt: string;
}

export interface NotificationRecord {
  notificationId: string;
  recipientUserId: string;
  recipientRole: UserRole;
  type: NotificationType;
  title: string;
  message: string;
  bookingId?: string;
  channel: "IN_APP" | "EMAIL" | "SMS_QUEUED" | "WHATSAPP_QUEUED";
  read: boolean;
  createdAt: string;
}

export interface SupportMessage {
  messageId: string;
  senderUserId: string;
  senderRole: UserRole;
  senderName: string;
  body: string;
  createdAt: string;
}

export interface SupportTicketRecord {
  ticketId: string;
  ticketNumber: string;
  createdByUserId: string;
  createdByRole: UserRole;
  createdByName: string;
  bookingId?: string;
  category: SupportCategory;
  subject: string;
  description: string;
  status: SupportTicketStatus;
  priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
  messages: SupportMessage[];
  resolutionNotes?: string;
  assignedAdminId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuditLogRecord {
  auditId: string;
  actorUserId: string;
  actorRole: UserRole | "SYSTEM";
  action: string;
  entityType: string;
  entityId: string;
  beforeSummary?: string;
  afterSummary?: string;
  requestId: string;
  createdAt: string;
}

export interface ServiceAreaRecord {
  areaId: string;
  city: string;
  zones: string[];
  active: boolean;
  nightSurchargeStartHour: number;
  nightSurchargeEndHour: number;
}

export interface SystemSettingRecord {
  key: string;
  value: string;
  description: string;
  updatedAt: string;
}

export interface EligibleDriverCandidate {
  driver: DriverRecord;
  matchScore: number;
  distanceKm: number;
  eligible: boolean;
  ineligibleReasons: string[];
}

export interface DriverLocationRecord {
  locationId: string;
  driverId: string;
  unitCode: string;
  bookingId?: string;
  latitude: number;
  longitude: number;
  speedKmh: number;
  heading: number;
  recordedAt: string;
}

export interface FleetUnitLocation extends DriverLocationRecord {
  driverName: string;
  driverMobile: string;
  availabilityStatus: DriverAvailabilityStatus;
  vehicleLabel: string;
  distanceFromHubKm: number;
  withinOperatingRadius: boolean;
  activeBookingNumber?: string;
  activeBookingStatus?: BookingStatus;
  pickupAddress?: string;
  dropAddress?: string;
  pickupLatitude?: number;
  pickupLongitude?: number;
  dropLatitude?: number;
  dropLongitude?: number;
}
