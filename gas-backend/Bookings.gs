/**
 * Booking Creation, Lifecycle Validation, Retrieval, and Cancellation
 */

var VALID_TRANSITIONS_GAS = {
  DRAFT: ["PENDING_VERIFICATION", "BOOKING_RECEIVED", "CANCELLED_BY_CUSTOMER"],
  PENDING_VERIFICATION: ["BOOKING_RECEIVED", "PENDING_ASSIGNMENT", "CANCELLED_BY_CUSTOMER", "CANCELLED_BY_ADMIN"],
  BOOKING_RECEIVED: ["PENDING_ASSIGNMENT", "DRIVER_ASSIGNED", "CANCELLED_BY_CUSTOMER", "CANCELLED_BY_ADMIN", "NO_DRIVER_AVAILABLE"],
  PENDING_ASSIGNMENT: ["DRIVER_ASSIGNED", "CANCELLED_BY_CUSTOMER", "CANCELLED_BY_ADMIN", "NO_DRIVER_AVAILABLE"],
  DRIVER_ASSIGNED: ["DRIVER_ACCEPTED", "PENDING_ASSIGNMENT", "CANCELLED_BY_CUSTOMER", "CANCELLED_BY_DRIVER", "CANCELLED_BY_ADMIN"],
  DRIVER_ACCEPTED: ["DRIVER_EN_ROUTE", "PENDING_ASSIGNMENT", "CANCELLED_BY_CUSTOMER", "CANCELLED_BY_DRIVER", "CANCELLED_BY_ADMIN"],
  DRIVER_EN_ROUTE: ["DRIVER_ARRIVED", "CANCELLED_BY_CUSTOMER", "CANCELLED_BY_DRIVER", "CANCELLED_BY_ADMIN"],
  DRIVER_ARRIVED: ["TRIP_STARTED", "CANCELLED_BY_CUSTOMER", "CANCELLED_BY_DRIVER", "CANCELLED_BY_ADMIN"],
  TRIP_STARTED: ["TRIP_IN_PROGRESS", "TRIP_COMPLETED", "CANCELLED_BY_ADMIN"],
  TRIP_IN_PROGRESS: ["TRIP_COMPLETED", "CANCELLED_BY_ADMIN"],
  TRIP_COMPLETED: ["PAYMENT_PENDING", "PAYMENT_COMPLETED"],
  PAYMENT_PENDING: ["PAYMENT_COMPLETED", "CANCELLED_BY_ADMIN"],
  PAYMENT_COMPLETED: [],
  CANCELLED_BY_CUSTOMER: [],
  CANCELLED_BY_DRIVER: ["PENDING_ASSIGNMENT"],
  CANCELLED_BY_ADMIN: [],
  NO_DRIVER_AVAILABLE: ["PENDING_ASSIGNMENT", "CANCELLED_BY_ADMIN"]
};

function assertValidBookingTransition_(fromStatus, toStatus) {
  var allowed = VALID_TRANSITIONS_GAS[fromStatus] || [];
  if (allowed.indexOf(toStatus) === -1) {
    throw createAppError_("Invalid booking status transition from " + fromStatus + " to " + toStatus, 400, "INVALID_TRANSITION");
  }
}

function hydrateBooking_(row) {
  return {
    bookingId: row.bookingId,
    bookingNumber: row.bookingNumber,
    customerId: row.customerId,
    customerName: row.customerName,
    customerMobile: row.customerMobile,
    customerEmail: row.customerEmail,
    pickupAddress: row.pickupAddress,
    pickupLandmark: row.pickupLandmark || "",
    pickupLatitude: row.pickupLatitude ? Number(row.pickupLatitude) : undefined,
    pickupLongitude: row.pickupLongitude ? Number(row.pickupLongitude) : undefined,
    pickupDate: row.pickupDate,
    pickupTime: row.pickupTime,
    dropAddress: row.dropAddress,
    dropLandmark: row.dropLandmark || "",
    dropLatitude: row.dropLatitude ? Number(row.dropLatitude) : undefined,
    dropLongitude: row.dropLongitude ? Number(row.dropLongitude) : undefined,
    tripType: row.tripType,
    vehicleCategory: row.vehicleCategory,
    transmissionType: row.transmissionType,
    estimatedHours: Number(row.estimatedHours || 1),
    estimatedDistanceKm: Number(row.estimatedDistanceKm || 1),
    passengers: Number(row.passengers || 1),
    extraStops: safeParseJson_(row.extraStopsJson, []),
    specialInstructions: row.specialInstructions || "",
    serviceCity: row.serviceCity,
    status: row.status,
    statusHistory: safeParseJson_(row.statusHistoryJson, []),
    assignedDriverId: row.assignedDriverId || undefined,
    assignedDriverName: row.assignedDriverName || undefined,
    assignedDriverMobile: row.assignedDriverMobile || undefined,
    pickupOtp: String(row.pickupOtp || ""),
    fareBreakdown: safeParseJson_(row.fareBreakdownJson, {}),
    paymentStatus: row.paymentStatus,
    paymentMethod: row.paymentMethod || undefined,
    cancellationReason: row.cancellationReason || undefined,
    cancelledBy: row.cancelledBy || undefined,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt
  };
}

function createBooking_(actor, payload) {
  var verified = authorizeRole_(actor, ["CUSTOMER", "ADMIN"]);
  return withScriptLock_(function () {
    var now = new Date().toISOString();
    var allBookings = readAllRows_(SHEET_NAMES.BOOKINGS);
    var nextSeq = allBookings.length + 1;
    var year = new Date().getFullYear();
    var bookingNumber = "BK-" + year + "-" + ("000000" + nextSeq).slice(-6);
    var bookingId = generatePermanentId_("BKG");
    var pickupOtp = String(Math.floor(1000 + Math.random() * 9000));

    var fareBreakdown = calculateFareBackend_({
      tripType: payload.tripType,
      vehicleCategory: payload.vehicleCategory,
      estimatedHours: Number(payload.estimatedHours || 2),
      estimatedDistanceKm: Number(payload.estimatedDistanceKm || 10),
      pickupTime: payload.pickupTime,
      extraStopsCount: (payload.extraStops || []).length
    });

    var history = [
      { status: "BOOKING_RECEIVED", changedAt: now, changedByUserId: verified.userId, changedByRole: verified.role, note: "Booking submitted" },
      { status: "PENDING_ASSIGNMENT", changedAt: now, changedByUserId: "SYSTEM", changedByRole: "SYSTEM", note: "Queued for dispatcher" }
    ];

    var record = {
      bookingId: bookingId,
      bookingNumber: bookingNumber,
      customerId: verified.customerId || payload.customerId || "CUS-WALKIN",
      customerName: payload.customerName,
      customerMobile: payload.customerMobile,
      customerEmail: payload.customerEmail,
      pickupAddress: payload.pickupAddress,
      pickupLandmark: payload.pickupLandmark || "",
      pickupLatitude: payload.pickupLatitude || "",
      pickupLongitude: payload.pickupLongitude || "",
      pickupDate: payload.pickupDate,
      pickupTime: payload.pickupTime,
      dropAddress: payload.dropAddress,
      dropLandmark: payload.dropLandmark || "",
      dropLatitude: payload.dropLatitude || "",
      dropLongitude: payload.dropLongitude || "",
      tripType: payload.tripType,
      vehicleCategory: payload.vehicleCategory,
      transmissionType: payload.transmissionType,
      estimatedHours: Number(payload.estimatedHours),
      estimatedDistanceKm: Number(payload.estimatedDistanceKm),
      passengers: Number(payload.passengers),
      extraStopsJson: JSON.stringify(payload.extraStops || []),
      specialInstructions: payload.specialInstructions || "",
      serviceCity: payload.serviceCity || "Namakkal",
      status: "PENDING_ASSIGNMENT",
      statusHistoryJson: JSON.stringify(history),
      assignedDriverId: "",
      assignedDriverName: "",
      assignedDriverMobile: "",
      pickupOtp: pickupOtp,
      fareBreakdownJson: JSON.stringify(fareBreakdown),
      paymentStatus: "UNPAID",
      paymentMethod: "",
      cancellationReason: "",
      cancelledBy: "",
      createdAt: now,
      updatedAt: now
    };

    insertRow_(SHEET_NAMES.BOOKINGS, record);
    createNotification_(verified.userId, "CUSTOMER", "BOOKING_CONFIRMATION", "Booking " + bookingNumber + " Confirmed", "Your driver request is queued for dispatch assignment.", bookingId);

    return hydrateBooking_(record);
  });
}

function getBookings_(actor) {
  var verified = verifySession_(actor);
  var rows = readAllRows_(SHEET_NAMES.BOOKINGS).map(hydrateBooking_);
  if (verified.role === "ADMIN") return rows.reverse();
  if (verified.role === "CUSTOMER") {
    return rows.filter(function (b) { return b.customerId === verified.customerId; }).reverse();
  }
  if (verified.role === "DRIVER") {
    return rows.filter(function (b) { return b.assignedDriverId === verified.driverId; }).reverse();
  }
  return [];
}

function getBooking_(actor, payload) {
  var verified = verifySession_(actor);
  var rows = readAllRows_(SHEET_NAMES.BOOKINGS).map(hydrateBooking_);
  for (var i = 0; i < rows.length; i++) {
    if (rows[i].bookingId === payload.bookingId) {
      var b = rows[i];
      if (verified.role === "ADMIN") return b;
      if (verified.role === "CUSTOMER" && b.customerId === verified.customerId) return b;
      if (verified.role === "DRIVER" && b.assignedDriverId === verified.driverId) return b;
      throw createAppError_("Forbidden", 403, "FORBIDDEN");
    }
  }
  return null;
}

function cancelBooking_(actor, payload, requestId) {
  var verified = verifySession_(actor);
  return withScriptLock_(function () {
    var rows = readAllRows_(SHEET_NAMES.BOOKINGS).map(hydrateBooking_);
    var booking = null;
    for (var i = 0; i < rows.length; i++) {
      if (rows[i].bookingId === payload.bookingId) {
        booking = rows[i];
        break;
      }
    }
    if (!booking) throw createAppError_("Booking not found", 404, "NOT_FOUND");

    var targetStatus = "CANCELLED_BY_ADMIN";
    if (verified.role === "CUSTOMER") {
      if (booking.customerId !== verified.customerId) throw createAppError_("Forbidden", 403, "FORBIDDEN");
      targetStatus = "CANCELLED_BY_CUSTOMER";
    } else if (verified.role === "DRIVER") {
      if (booking.assignedDriverId !== verified.driverId) throw createAppError_("Forbidden", 403, "FORBIDDEN");
      targetStatus = "CANCELLED_BY_DRIVER";
    }

    assertValidBookingTransition_(booking.status, targetStatus);
    var now = new Date().toISOString();
    var history = booking.statusHistory || [];
    history.push({
      status: targetStatus,
      changedAt: now,
      changedByUserId: verified.userId,
      changedByRole: verified.role,
      note: payload.reason
    });

    if (booking.assignedDriverId) {
      updateRowByKey_(SHEET_NAMES.DRIVERS, "driverId", booking.assignedDriverId, {
        availabilityStatus: "AVAILABLE",
        updatedAt: now
      });
    }

    var finalStatus = targetStatus;
    var patch = {
      status: finalStatus,
      cancellationReason: payload.reason,
      cancelledBy: verified.role,
      updatedAt: now
    };

    if (targetStatus === "CANCELLED_BY_DRIVER") {
      finalStatus = "PENDING_ASSIGNMENT";
      history.push({
        status: "PENDING_ASSIGNMENT",
        changedAt: now,
        changedByUserId: "SYSTEM",
        changedByRole: "SYSTEM",
        note: "Returned to dispatch queue after driver cancellation"
      });
      patch.status = finalStatus;
      patch.assignedDriverId = "";
      patch.assignedDriverName = "";
      patch.assignedDriverMobile = "";
    }
    patch.statusHistoryJson = JSON.stringify(history);

    var updated = updateRowByKey_(SHEET_NAMES.BOOKINGS, "bookingId", booking.bookingId, patch);
    if (verified.role === "ADMIN") {
      logAdminAction_(verified, "CANCEL_BOOKING", "Booking", booking.bookingId, "status=" + booking.status, "status=" + finalStatus, requestId);
    }
    return hydrateBooking_(updated);
  });
}
