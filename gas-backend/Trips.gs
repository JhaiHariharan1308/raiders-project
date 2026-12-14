/**
 * Driver Trip Lifecycle Execution (En Route -> Arrived -> OTP -> Start -> Complete)
 */

function performTripAction_(driverActor, payload) {
  var driver = authorizeRole_(driverActor, ["DRIVER"]);
  return withScriptLock_(function () {
    var booking = getBooking_(driverActor, { bookingId: payload.bookingId });
    if (!booking) throw createAppError_("Booking not found", 404, "NOT_FOUND");
    if (booking.assignedDriverId !== driver.driverId) {
      throw createAppError_("You are not assigned to this booking", 403, "NOT_ASSIGNED_DRIVER");
    }

    var map = {
      EN_ROUTE: "DRIVER_EN_ROUTE",
      ARRIVED: "DRIVER_ARRIVED",
      START_TRIP: "TRIP_STARTED",
      IN_PROGRESS: "TRIP_IN_PROGRESS",
      COMPLETE_TRIP: "TRIP_COMPLETED"
    };
    var nextStatus = map[payload.action];
    assertValidBookingTransition_(booking.status, nextStatus);

    if (payload.action === "START_TRIP") {
      if (!payload.otp || String(payload.otp).trim() !== String(booking.pickupOtp)) {
        throw createAppError_("Invalid 4-digit customer pickup OTP", 400, "INVALID_PICKUP_OTP");
      }
    }

    var now = new Date().toISOString();
    var trips = readAllRows_(SHEET_NAMES.TRIPS);
    var trip = null;
    for (var i = 0; i < trips.length; i++) {
      if (trips[i].bookingId === booking.bookingId) {
        trip = trips[i];
        break;
      }
    }

    if (!trip) {
      trip = {
        tripId: generatePermanentId_("TRP"),
        bookingId: booking.bookingId,
        bookingNumber: booking.bookingNumber,
        driverId: driver.driverId,
        customerId: booking.customerId,
        enRouteAt: "",
        arrivedAt: "",
        otpVerifiedAt: "",
        startedAt: "",
        completedAt: "",
        startLocation: "",
        endLocation: "",
        actualDurationMinutes: 0,
        actualDistanceKm: 0,
        status: "EN_ROUTE",
        notes: ""
      };
      insertRow_(SHEET_NAMES.TRIPS, trip);
    }

    var tripPatch = {};
    if (payload.action === "EN_ROUTE") {
      tripPatch = { enRouteAt: now, status: "EN_ROUTE" };
    } else if (payload.action === "ARRIVED") {
      tripPatch = { arrivedAt: now, status: "ARRIVED" };
    } else if (payload.action === "START_TRIP") {
      tripPatch = { otpVerifiedAt: now, startedAt: now, startLocation: payload.locationText || booking.pickupAddress, status: "STARTED" };
      updateRowByKey_(SHEET_NAMES.DRIVERS, "driverId", driver.driverId, { availabilityStatus: "ON_TRIP", updatedAt: now });
    } else if (payload.action === "IN_PROGRESS") {
      tripPatch = { status: "IN_PROGRESS" };
    } else if (payload.action === "COMPLETE_TRIP") {
      if (!trip.startedAt) throw createAppError_("Cannot complete trip before starting", 400, "TRIP_NOT_STARTED");
      var mins = Math.max(1, Math.round((new Date().getTime() - new Date(trip.startedAt).getTime()) / 60000));
      tripPatch = {
        completedAt: now,
        endLocation: payload.locationText || booking.dropAddress,
        actualDurationMinutes: mins,
        actualDistanceKm: payload.actualDistanceKm || booking.estimatedDistanceKm,
        status: "COMPLETED",
        notes: payload.notes || ""
      };
      var drvRows = readAllRows_(SHEET_NAMES.DRIVERS);
      var currentTrips = 0;
      for (var d = 0; d < drvRows.length; d++) {
        if (drvRows[d].driverId === driver.driverId) {
          currentTrips = Number(drvRows[d].totalTrips || 0);
          break;
        }
      }
      updateRowByKey_(SHEET_NAMES.DRIVERS, "driverId", driver.driverId, {
        availabilityStatus: "AVAILABLE",
        totalTrips: currentTrips + 1,
        updatedAt: now
      });
    }

    var updatedTrip = updateRowByKey_(SHEET_NAMES.TRIPS, "tripId", trip.tripId, tripPatch);
    var history = booking.statusHistory || [];
    history.push({ status: nextStatus, changedAt: now, changedByUserId: driver.userId, changedByRole: "DRIVER", note: payload.notes || "" });

    var bookingPatch = {
      status: nextStatus,
      statusHistoryJson: JSON.stringify(history),
      updatedAt: now
    };

    if (nextStatus === "TRIP_COMPLETED") {
      bookingPatch.status = "PAYMENT_PENDING";
      bookingPatch.paymentStatus = "PENDING";
      history.push({ status: "PAYMENT_PENDING", changedAt: now, changedByUserId: "SYSTEM", changedByRole: "SYSTEM", note: "Awaiting payment" });
      bookingPatch.statusHistoryJson = JSON.stringify(history);

      createPaymentRecord_(booking);
      calculateDriverEarnings_(booking, driver);
    }

    var updatedBooking = updateRowByKey_(SHEET_NAMES.BOOKINGS, "bookingId", booking.bookingId, bookingPatch);
    return { booking: hydrateBooking_(updatedBooking), trip: updatedTrip };
  });
}

function getTripHistory_(actor) {
  var verified = verifySession_(actor);
  var rows = readAllRows_(SHEET_NAMES.TRIPS);
  if (verified.role === "ADMIN") return rows.reverse();
  if (verified.role === "DRIVER") return rows.filter(function (t) { return t.driverId === verified.driverId; }).reverse();
  if (verified.role === "CUSTOMER") return rows.filter(function (t) { return t.customerId === verified.customerId; }).reverse();
  return [];
}

function updateDriverLocation_(actor, payload) {
  var verified = authorizeRole_(actor, ["DRIVER", "ADMIN"]);
  var targetDriverId = verified.role === "DRIVER" ? verified.driverId : payload.driverId;
  if (!targetDriverId) throw createAppError_("driverId is required", 400, "VALIDATION_ERROR");

  var now = new Date().toISOString();
  var existing = readAllRows_(SHEET_NAMES.DRIVER_LOCATIONS);
  var matched = null;
  for (var i = 0; i < existing.length; i++) {
    if (existing[i].driverId === targetDriverId) {
      matched = existing[i];
      break;
    }
  }
  if (matched) {
    return updateRowByKey_(SHEET_NAMES.DRIVER_LOCATIONS, "locationId", matched.locationId, {
      bookingId: payload.bookingId || matched.bookingId || "",
      latitude: Number(payload.latitude),
      longitude: Number(payload.longitude),
      recordedAt: now
    });
  }
  var created = {
    locationId: generatePermanentId_("LOCGPS"),
    driverId: targetDriverId,
    bookingId: payload.bookingId || "",
    latitude: Number(payload.latitude),
    longitude: Number(payload.longitude),
    recordedAt: now
  };
  insertRow_(SHEET_NAMES.DRIVER_LOCATIONS, created);
  return created;
}

function getFleetLocations_(actor, payload) {
  var verified = verifySession_(actor);
  var locs = readAllRows_(SHEET_NAMES.DRIVER_LOCATIONS);
  var drivers = readAllRows_(SHEET_NAMES.DRIVERS).map(hydrateDriver_);
  var bookings = readAllRows_(SHEET_NAMES.BOOKINGS).map(hydrateBooking_);

  var driverMap = {};
  for (var d = 0; d < drivers.length; d++) driverMap[drivers[d].driverId] = drivers[d];

  var allowedDriverIds = null;
  if (verified.role === "DRIVER") {
    allowedDriverIds = [verified.driverId];
  } else if (verified.role === "CUSTOMER") {
    allowedDriverIds = [];
    for (var b = 0; b < bookings.length; b++) {
      var bk = bookings[b];
      if (bk.customerId === verified.customerId && bk.assignedDriverId && (!payload.bookingId || bk.bookingId === payload.bookingId)) {
        allowedDriverIds.push(bk.assignedDriverId);
      }
    }
  }

  var result = [];
  for (var i = 0; i < locs.length; i++) {
    var l = locs[i];
    if (allowedDriverIds && allowedDriverIds.indexOf(l.driverId) === -1) continue;
    var drv = driverMap[l.driverId] || {};
    var activeBk = null;
    for (var j = 0; j < bookings.length; j++) {
      var bkRow = bookings[j];
      if (verified.role === "CUSTOMER" && bkRow.customerId !== verified.customerId) continue;
      if (bkRow.assignedDriverId === l.driverId && ["DRIVER_ASSIGNED", "DRIVER_ACCEPTED", "DRIVER_EN_ROUTE", "DRIVER_ARRIVED", "TRIP_STARTED", "TRIP_IN_PROGRESS"].indexOf(bkRow.status) !== -1) {
        activeBk = bkRow;
        break;
      }
    }
    result.push({
      locationId: l.locationId,
      driverId: l.driverId,
      unitCode: "V-" + ("0" + (i + 1)).slice(-2),
      bookingId: l.bookingId || (activeBk ? activeBk.bookingId : undefined),
      latitude: Number(l.latitude),
      longitude: Number(l.longitude),
      speedKmh: 28,
      heading: 0,
      recordedAt: l.recordedAt,
      driverName: drv.fullName || l.driverId,
      driverMobile: drv.mobile || "",
      availabilityStatus: drv.availabilityStatus || "AVAILABLE",
      vehicleLabel: (drv.vehicleCategories || []).join(" / ") || "SEDAN",
      distanceFromHubKm: 0,
      withinOperatingRadius: true,
      activeBookingNumber: activeBk ? activeBk.bookingNumber : undefined,
      activeBookingStatus: activeBk ? activeBk.status : undefined,
      pickupAddress: activeBk ? activeBk.pickupAddress : undefined,
      dropAddress: activeBk ? activeBk.dropAddress : undefined,
      pickupLatitude: activeBk ? activeBk.pickupLatitude : undefined,
      pickupLongitude: activeBk ? activeBk.pickupLongitude : undefined,
      dropLatitude: activeBk ? activeBk.dropLatitude : undefined,
      dropLongitude: activeBk ? activeBk.dropLongitude : undefined
    });
  }
  return result;
}

function rateBooking_(actor, payload) {
  var verified = authorizeRole_(actor, ["CUSTOMER", "ADMIN"]);
  var booking = getBooking_(actor, { bookingId: payload.bookingId });
  if (!booking) throw createAppError_("Booking not found", 404, "NOT_FOUND");
  if (["TRIP_COMPLETED", "PAYMENT_PENDING", "PAYMENT_COMPLETED"].indexOf(booking.status) === -1) {
    throw createAppError_("Ratings can only be submitted after trip completion", 400, "TRIP_NOT_COMPLETED");
  }
  var score = Math.max(1, Math.min(5, Number(payload.score || 5)));
  var now = new Date().toISOString();
  insertRow_(SHEET_NAMES.RATINGS, {
    ratingId: generatePermanentId_("RAT"),
    bookingId: booking.bookingId,
    tripId: "",
    customerId: booking.customerId,
    driverId: booking.assignedDriverId || "",
    score: score,
    feedback: payload.feedback || "",
    createdAt: now
  });
  return booking;
}
