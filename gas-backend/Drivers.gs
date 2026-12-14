/**
 * Driver Management, Verification, Availability, and Eligibility Scoring
 */

function hydrateDriver_(row) {
  return {
    driverId: row.driverId,
    userId: row.userId,
    fullName: row.fullName,
    mobile: row.mobile,
    email: row.email,
    dateOfBirth: row.dateOfBirth,
    address: row.address,
    city: row.city,
    experienceYears: Number(row.experienceYears || 0),
    licenceNumber: row.licenceNumber,
    licenceExpiryDate: row.licenceExpiryDate,
    emergencyContactName: row.emergencyContactName,
    emergencyContactPhone: row.emergencyContactPhone,
    registrationStatus: row.registrationStatus,
    availabilityStatus: row.availabilityStatus,
    rating: Number(row.rating || 0),
    totalTrips: Number(row.totalTrips || 0),
    acceptanceRate: Number(row.acceptanceRate || 100),
    serviceAreas: safeParseJson_(row.serviceAreasJson, []),
    languages: safeParseJson_(row.languagesJson, []),
    manualTransmission: row.manualTransmission === true || row.manualTransmission === "true" || row.manualTransmission === "TRUE",
    automaticTransmission: row.automaticTransmission === true || row.automaticTransmission === "true" || row.automaticTransmission === "TRUE",
    vehicleCategories: safeParseJson_(row.vehicleCategoriesJson, []),
    documentsValid: row.documentsValid === true || row.documentsValid === "true" || row.documentsValid === "TRUE",
    joinedAt: row.joinedAt,
    updatedAt: row.updatedAt,
    verificationNotes: row.verificationNotes || ""
  };
}

function getDrivers_(actor) {
  var verified = authorizeRole_(actor, ["ADMIN", "DRIVER"]);
  var rows = readAllRows_(SHEET_NAMES.DRIVERS).map(hydrateDriver_);
  if (verified.role === "DRIVER") {
    return rows.filter(function (d) { return d.driverId === verified.driverId; });
  }
  return rows;
}

function getDriver_(actor, payload) {
  var verified = authorizeRole_(actor, ["ADMIN", "DRIVER"]);
  if (verified.role === "DRIVER" && verified.driverId !== payload.driverId) {
    throw createAppError_("Forbidden", 403, "FORBIDDEN");
  }
  var drivers = readAllRows_(SHEET_NAMES.DRIVERS).map(hydrateDriver_);
  var driver = null;
  for (var i = 0; i < drivers.length; i++) {
    if (drivers[i].driverId === payload.driverId) {
      driver = drivers[i];
      break;
    }
  }
  if (!driver) return null;

  var docs = readAllRows_(SHEET_NAMES.DRIVER_DOCUMENTS).filter(function (d) { return d.driverId === driver.driverId; });
  var assignments = readAllRows_(SHEET_NAMES.BOOKING_ASSIGNMENTS).filter(function (a) { return a.driverId === driver.driverId; });
  var trips = readAllRows_(SHEET_NAMES.TRIPS).filter(function (t) { return t.driverId === driver.driverId; });
  var earnings = readAllRows_(SHEET_NAMES.DRIVER_EARNINGS).filter(function (e) { return e.driverId === driver.driverId; });

  return {
    driver: driver,
    documents: docs,
    assignments: assignments,
    trips: trips,
    earnings: earnings
  };
}

function updateDriverStatus_(adminActor, payload, requestId) {
  var admin = authorizeRole_(adminActor, ["ADMIN"]);
  var now = new Date().toISOString();
  var drivers = readAllRows_(SHEET_NAMES.DRIVERS);
  var existing = null;
  for (var i = 0; i < drivers.length; i++) {
    if (drivers[i].driverId === payload.driverId) {
      existing = drivers[i];
      break;
    }
  }
  if (!existing) throw createAppError_("Driver not found", 404, "NOT_FOUND");

  var status = payload.status;
  var patch = {
    registrationStatus: status,
    verificationNotes: payload.notes || existing.verificationNotes,
    updatedAt: now
  };
  if (status === "APPROVED") {
    patch.documentsValid = true;
    if (existing.availabilityStatus === "SUSPENDED") patch.availabilityStatus = "OFFLINE";
    updateRowByKey_(SHEET_NAMES.USERS, "userId", existing.userId, { accountStatus: "ACTIVE", updatedAt: now });
  } else if (status === "SUSPENDED" || status === "REJECTED") {
    patch.availabilityStatus = "SUSPENDED";
    updateRowByKey_(SHEET_NAMES.USERS, "userId", existing.userId, { accountStatus: "SUSPENDED", updatedAt: now });
  }

  var updated = updateRowByKey_(SHEET_NAMES.DRIVERS, "driverId", payload.driverId, patch);
  logAdminAction_(admin, "DRIVER_" + status, "Driver", payload.driverId, "status=" + existing.registrationStatus, "status=" + status, requestId);
  return hydrateDriver_(updated);
}

function updateAvailability_(actor, payload) {
  var verified = authorizeRole_(actor, ["DRIVER", "ADMIN"]);
  if (verified.role === "DRIVER" && verified.driverId !== payload.driverId) {
    throw createAppError_("Forbidden", 403, "FORBIDDEN");
  }
  var drivers = readAllRows_(SHEET_NAMES.DRIVERS).map(hydrateDriver_);
  var driver = null;
  for (var i = 0; i < drivers.length; i++) {
    if (drivers[i].driverId === payload.driverId) {
      driver = drivers[i];
      break;
    }
  }
  if (!driver) throw createAppError_("Driver not found", 404, "NOT_FOUND");

  if (payload.availability === "AVAILABLE" && (driver.registrationStatus !== "APPROVED" || !driver.documentsValid)) {
    throw createAppError_("Driver must be APPROVED with valid documents before going Online", 400, "DRIVER_NOT_ELIGIBLE");
  }
  if (driver.availabilityStatus === "ON_TRIP" && payload.availability === "OFFLINE") {
    throw createAppError_("Cannot go offline during an active trip", 400, "ACTIVE_TRIP_IN_PROGRESS");
  }

  var updated = updateRowByKey_(SHEET_NAMES.DRIVERS, "driverId", payload.driverId, {
    availabilityStatus: payload.availability,
    updatedAt: new Date().toISOString()
  });
  return hydrateDriver_(updated);
}

function reviewDriverDocument_(adminActor, payload, requestId) {
  var admin = authorizeRole_(adminActor, ["ADMIN"]);
  var now = new Date().toISOString();
  var updated = updateRowByKey_(SHEET_NAMES.DRIVER_DOCUMENTS, "documentId", payload.documentId, {
    verificationStatus: payload.verificationStatus,
    reviewedBy: admin.userId,
    reviewedAt: now,
    rejectionReason: payload.rejectionReason || ""
  });
  if (!updated) throw createAppError_("Document not found", 404, "NOT_FOUND");

  var allDocs = readAllRows_(SHEET_NAMES.DRIVER_DOCUMENTS).filter(function (d) {
    return d.driverId === updated.driverId;
  });
  var allValid = allDocs.length > 0 && allDocs.every(function (d) { return d.verificationStatus === "VERIFIED"; });
  updateRowByKey_(SHEET_NAMES.DRIVERS, "driverId", updated.driverId, {
    documentsValid: allValid,
    updatedAt: now
  });

  logAdminAction_(admin, "REVIEW_DOCUMENT", "DriverDocument", payload.documentId, "", "status=" + payload.verificationStatus, requestId);
  return updated;
}

function evaluateDriverEligibility_(driver, booking, allBookings) {
  var reasons = [];
  var today = new Date().toISOString().slice(0, 10);

  if (driver.registrationStatus !== "APPROVED") reasons.push("Status is " + driver.registrationStatus);
  if (!driver.documentsValid) reasons.push("Documents pending verification");
  if (driver.licenceExpiryDate && driver.licenceExpiryDate < today) reasons.push("Driving licence expired");
  if (driver.availabilityStatus !== "AVAILABLE") reasons.push("Currently " + driver.availabilityStatus);
  if (booking.transmissionType === "AUTOMATIC" && !driver.automaticTransmission) reasons.push("No Automatic certification");
  if (booking.transmissionType === "MANUAL" && !driver.manualTransmission) reasons.push("No Manual certification");
  if (driver.vehicleCategories.indexOf(booking.vehicleCategory) === -1) reasons.push("Missing " + booking.vehicleCategory + " skill");

  var areaMatch = driver.serviceAreas.some(function (a) {
    return String(a).toLowerCase() === String(booking.serviceCity).toLowerCase();
  });
  if (!areaMatch) reasons.push("Outside service area (" + booking.serviceCity + ")");

  var activeConflict = allBookings.some(function (b) {
    return b.bookingId !== booking.bookingId &&
      b.assignedDriverId === driver.driverId &&
      b.pickupDate === booking.pickupDate &&
      ["DRIVER_ASSIGNED", "DRIVER_ACCEPTED", "DRIVER_EN_ROUTE", "DRIVER_ARRIVED", "TRIP_STARTED", "TRIP_IN_PROGRESS"].indexOf(b.status) !== -1;
  });
  if (activeConflict) reasons.push("Conflicting booking on same date");

  var eligible = reasons.length === 0;
  var distanceKm = 3.2;
  var matchScore = eligible
    ? Math.round(driver.rating * 12 + driver.acceptanceRate * 0.3 + Math.min(driver.experienceYears, 15) * 1.5 - distanceKm)
    : 0;

  return {
    driver: driver,
    matchScore: matchScore,
    distanceKm: distanceKm,
    eligible: eligible,
    ineligibleReasons: reasons
  };
}

function getEligibleDrivers_(adminActor, payload) {
  authorizeRole_(adminActor, ["ADMIN"]);
  var bookings = readAllRows_(SHEET_NAMES.BOOKINGS).map(hydrateBooking_);
  var booking = null;
  for (var i = 0; i < bookings.length; i++) {
    if (bookings[i].bookingId === payload.bookingId) {
      booking = bookings[i];
      break;
    }
  }
  if (!booking) throw createAppError_("Booking not found", 404, "NOT_FOUND");
  var drivers = readAllRows_(SHEET_NAMES.DRIVERS).map(hydrateDriver_);
  return drivers
    .map(function (d) { return evaluateDriverEligibility_(d, booking, bookings); })
    .sort(function (a, b) { return (b.eligible ? 1 : 0) - (a.eligible ? 1 : 0) || b.matchScore - a.matchScore; });
}
