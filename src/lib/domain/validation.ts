import { z } from "zod";

export const loginSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(3, "Enter your registered email or mobile number"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const customerRegisterSchema = z
  .object({
    fullName: z.string().trim().min(2, "Full name is required").max(80),
    mobile: z
      .string()
      .trim()
      .regex(/^[+]?[0-9\s-]{8,15}$/, "Enter a valid mobile number"),
    email: z.string().trim().email("Enter a valid email address"),
    city: z.string().trim().min(2, "City is required").default("Namakkal"),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(100),
    confirmPassword: z.string(),
    acceptTerms: z.boolean().refine((val) => val === true, {
      message: "You must accept the terms of service",
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const createBookingSchema = z.object({
  customerName: z.string().trim().min(2, "Customer name is required"),
  customerMobile: z
    .string()
    .trim()
    .regex(/^[+]?[0-9\s-]{8,15}$/, "Valid mobile number required"),
  customerEmail: z.string().trim().email("Valid email required"),
  pickupAddress: z.string().trim().min(4, "Pickup address is required"),
  pickupLandmark: z.string().trim().optional(),
  pickupLatitude: z.number().min(-90).max(90).optional(),
  pickupLongitude: z.number().min(-180).max(180).optional(),
  pickupDate: z.string().trim().min(8, "Pickup date is required"),
  pickupTime: z.string().trim().min(4, "Pickup time is required"),
  dropAddress: z.string().trim().min(4, "Drop address is required"),
  dropLandmark: z.string().trim().optional(),
  dropLatitude: z.number().min(-90).max(90).optional(),
  dropLongitude: z.number().min(-180).max(180).optional(),
  tripType: z.enum(["ONE_WAY", "ROUND_TRIP", "HOURLY", "OUTSTATION"]),
  vehicleCategory: z.enum(["HATCHBACK", "SEDAN", "SUV", "LUXURY", "MPV"]),
  transmissionType: z.enum(["MANUAL", "AUTOMATIC"]),
  estimatedHours: z.coerce.number().min(1).max(240),
  estimatedDistanceKm: z.coerce.number().min(1).max(3000),
  passengers: z.coerce.number().int().min(1).max(8),
  extraStops: z.array(z.string().trim()).max(5).default([]),
  specialInstructions: z.string().trim().max(500).optional(),
  serviceCity: z.string().trim().min(2).default("Namakkal"),
});

export const driverRegisterSchema = z
  .object({
    fullName: z.string().trim().min(2, "Full name is required").max(80),
    mobile: z
      .string()
      .trim()
      .regex(/^[+]?[0-9\s-]{8,15}$/, "Enter a valid mobile number"),
    email: z.string().trim().email("Enter a valid email address"),
    password: z.string().min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string(),
    dateOfBirth: z.string().trim().min(8, "Date of birth is required"),
    address: z.string().trim().min(5, "Residential address is required"),
    city: z.string().trim().min(2, "City is required"),
    experienceYears: z.coerce.number().int().min(1).max(50),
    licenceNumber: z
      .string()
      .trim()
      .min(6, "Valid driving licence number is required"),
    licenceExpiryDate: z.string().trim().min(8, "Licence expiry date is required"),
    manualTransmission: z.boolean(),
    automaticTransmission: z.boolean(),
    vehicleCategories: z
      .array(z.enum(["HATCHBACK", "SEDAN", "SUV", "LUXURY", "MPV"]))
      .min(1, "Select at least one vehicle category"),
    languages: z.array(z.string().trim()).min(1, "Select at least one language"),
    emergencyContactName: z.string().trim().min(2, "Emergency contact required"),
    emergencyContactPhone: z
      .string()
      .trim()
      .regex(/^[+]?[0-9\s-]{8,15}$/, "Valid emergency phone required"),
    serviceAreas: z.array(z.string().trim()).min(1, "Select at least one service area"),
    profilePhotoName: z.string().trim().min(1, "Profile photo reference is required"),
    licenceFrontName: z.string().trim().min(1, "Licence front document is required"),
    licenceBackName: z.string().trim().min(1, "Licence back document is required"),
    addressProofName: z.string().trim().min(1, "Address proof document is required"),
    otherDocumentName: z.string().trim().optional(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  })
  .refine((d) => d.manualTransmission || d.automaticTransmission, {
    message: "Select at least Manual or Automatic transmission skill",
    path: ["manualTransmission"],
  });

export const assignDriverSchema = z.object({
  bookingId: z.string().trim().min(1),
  driverId: z.string().trim().min(1),
  notes: z.string().trim().max(300).optional(),
});

export const driverRejectSchema = z.object({
  assignmentId: z.string().trim().min(1),
  reason: z.enum([
    "NOT_AVAILABLE",
    "TOO_FAR",
    "PERSONAL_REASON",
    "SCHEDULE_CONFLICT",
    "OTHER",
  ]),
  notes: z.string().trim().max(300).optional(),
});

export const tripActionSchema = z.object({
  bookingId: z.string().trim().min(1),
  action: z.enum([
    "EN_ROUTE",
    "ARRIVED",
    "START_TRIP",
    "IN_PROGRESS",
    "COMPLETE_TRIP",
  ]),
  otp: z.string().trim().optional(),
  locationText: z.string().trim().optional(),
  actualDistanceKm: z.coerce.number().min(0).optional(),
  notes: z.string().trim().max(400).optional(),
});

export const cancelBookingSchema = z.object({
  bookingId: z.string().trim().min(1),
  reason: z.string().trim().min(3, "Cancellation reason is required").max(400),
});

export const recordPaymentSchema = z.object({
  bookingId: z.string().trim().min(1),
  method: z.enum(["CASH", "UPI", "ONLINE", "OTHER"]),
  status: z.enum([
    "UNPAID",
    "PENDING",
    "PAID",
    "FAILED",
    "PARTIALLY_PAID",
    "REFUNDED",
  ]),
  amount: z.coerce.number().min(0),
  transactionRef: z.string().trim().max(100).optional(),
});

export const createSupportTicketSchema = z.object({
  bookingId: z.string().trim().optional(),
  category: z.enum([
    "BOOKING_ISSUE",
    "DRIVER_ISSUE",
    "PAYMENT_ISSUE",
    "SAFETY_ISSUE",
    "TECHNICAL_ISSUE",
    "OTHER",
  ]),
  subject: z.string().trim().min(4, "Subject is required").max(120),
  description: z.string().trim().min(10, "Please describe the issue").max(1500),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]).default("MEDIUM"),
});

export const pricingRuleUpdateSchema = z.object({
  ruleId: z.string().trim().min(1),
  baseFare: z.coerce.number().min(0),
  perHourRate: z.coerce.number().min(0),
  perKmRate: z.coerce.number().min(0),
  includedHours: z.coerce.number().min(1),
  includedKm: z.coerce.number().min(0),
  nightChargeFlat: z.coerce.number().min(0),
  outstationPerDayAllowance: z.coerce.number().min(0),
  extraStopCharge: z.coerce.number().min(0),
  waitingChargePer15Min: z.coerce.number().min(0),
  taxPercent: z.coerce.number().min(0).max(30),
  convenienceFee: z.coerce.number().min(0),
  commissionPercent: z.coerce.number().min(0).max(60),
  cancellationFeeBeforeAssign: z.coerce.number().min(0),
  cancellationFeeAfterAssign: z.coerce.number().min(0),
  cancellationFeeEnRoute: z.coerce.number().min(0),
  cancellationFeeArrived: z.coerce.number().min(0),
  active: z.boolean(),
});

export const contactInquirySchema = z.object({
  name: z.string().trim().min(2, "Name is required"),
  email: z.string().trim().email("Valid email required"),
  phone: z.string().trim().min(8, "Phone number required"),
  topic: z.enum([
    "BOOKING_HELP",
    "PERMANENT_DRIVER",
    "CORPORATE_PLAN",
    "DRIVER_APPLICATION",
    "PARTNERSHIP",
    "SERVICE_AREA_REQUEST",
    "OTHER",
  ]),
  message: z.string().trim().min(10, "Message must be at least 10 characters"),
});

export const locationUpdateSchema = z.object({
  driverId: z.string().trim().min(1).optional(),
  bookingId: z.string().trim().optional(),
  latitude: z.coerce.number().min(-90).max(90),
  longitude: z.coerce.number().min(-180).max(180),
  speedKmh: z.coerce.number().min(0).max(180).default(28),
  heading: z.coerce.number().min(0).max(360).default(0),
});

export const rateBookingSchema = z.object({
  bookingId: z.string().trim().min(1),
  score: z.coerce.number().int().min(1).max(5),
  feedback: z.string().trim().max(400).optional(),
});
