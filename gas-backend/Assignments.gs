/**
 * Driver Dispatch, Assignment, Acceptance, Rejection, and Reassignment (Lock-protected)
 */

function assignDriver_(adminActor, payload, requestId) {
  var admin = authorizeRole_(adminActor, ["ADMIN"]);
  return withScriptLock_(function () {
    var bookings = readAllRows_(SHEET_NAMES.BOOKINGS).map(hydrateBooking_);
    var booking = null;
    for (var i = 0; i < bookings.length; i++) {
      if (bookings[i].bookingId === payload.bookingId) {
        booking = bookings[i];
        break;
      }
    }
    if (!booking) throw createAppError_("Booking not found", 404, "NOT_FOUND");
    assertValidBookingTransition_(booking.status, "DRIVER_ASSIGNED");

    var drivers = readAllRows_(SHEET_NAMES.DRIVERS).map(hydrateDriver_);
    var driver = null;
    for (var d = 0; d < drivers.length; d++) {
      if (drivers[d].driverId === payload.driverId) {
        driver = drivers[d];
        break;
      }
    }
    if (!driver) throw createAppError_("Driver not found", 404, "NOT_FOUND");

    var elig = evaluateDriverEligibility_(driver, booking, bookings);
    if (!elig.eligible) {
      throw createAppError_("Driver is ineligible: " + elig.ineligibleReasons.join("; "), 400, "DRIVER_INELIGIBLE");
    }

    var now = new Date().toISOString();
    var assignment = {
      assignmentId: generatePermanentId_("ASG"),
      bookingId: booking.bookingId,
      bookingNumber: booking.bookingNumber,
      driverId: driver.driverId,
      driverName: driver.fullName,
      assignedByUserId: admin.userId,
      status: "PENDING_RESPONSE",
      assignedAt: now,
      respondedAt: "",
      rejectionReason: "",
      notes: payload.notes || ""
    };
    insertRow_(SHEET_NAMES.BOOKING_ASSIGNMENTS, assignment);

    var history = booking.statusHistory || [];
    history.push({
      status: "DRIVER_ASSIGNED",
      changedAt: now,
      changedByUserId: admin.userId,
      changedByRole: "ADMIN",
      note: "Assigned to " + driver.fullName
    });

    var updatedBooking = updateRowByKey_(SHEET_NAMES.BOOKINGS, "bookingId", booking.bookingId, {
      status: "DRIVER_ASSIGNED",
      assignedDriverId: driver.driverId,
      assignedDriverName: driver.fullName,
      assignedDriverMobile: driver.mobile,
      statusHistoryJson: JSON.stringify(history),
      updatedAt: now
    });

    updateRowByKey_(SHEET_NAMES.DRIVERS, "driverId", driver.driverId, {
      availabilityStatus: "RESERVED",
      updatedAt: now
    });

    logAdminAction_(admin, "ASSIGN_DRIVER", "Booking", booking.bookingId, "status=" + booking.status, "driverId=" + driver.driverId, requestId);
    createNotification_(driver.userId, "DRIVER", "DRIVER_ASSIGNED", "New Assignment: " + booking.bookingNumber, booking.pickupDate + " " + booking.pickupTime + " - " + booking.pickupAddress, booking.bookingId);

    return { booking: hydrateBooking_(updatedBooking), assignment: assignment };
  });
}

function reassignDriver_(adminActor, payload, requestId) {
  var admin = authorizeRole_(adminActor, ["ADMIN"]);
  withScriptLock_(function () {
    var bookings = readAllRows_(SHEET_NAMES.BOOKINGS).map(hydrateBooking_);
    var booking = null;
    for (var i = 0; i < bookings.length; i++) {
      if (bookings[i].bookingId === payload.bookingId) {
        booking = bookings[i];
        break;
      }
    }
    if (!booking) throw createAppError_("Booking not found", 404, "NOT_FOUND");

    var now = new Date().toISOString();
    if (booking.assignedDriverId) {
      updateRowByKey_(SHEET_NAMES.DRIVERS, "driverId", booking.assignedDriverId, {
        availabilityStatus: "AVAILABLE",
        updatedAt: now
      });
      var assignments = readAllRows_(SHEET_NAMES.BOOKING_ASSIGNMENTS);
      for (var a = 0; a < assignments.length; a++) {
        if (assignments[a].bookingId === booking.bookingId && (assignments[a].status === "PENDING_RESPONSE" || assignments[a].status === "ACCEPTED")) {
          updateRowByKey_(SHEET_NAMES.BOOKING_ASSIGNMENTS, "assignmentId", assignments[a].assignmentId, {
            status: "REASSIGNED",
            respondedAt: now
          });
        }
      }
      var history = booking.statusHistory || [];
      history.push({ status: "PENDING_ASSIGNMENT", changedAt: now, changedByUserId: admin.userId, changedByRole: "ADMIN", note: "Reassigning driver" });
      updateRowByKey_(SHEET_NAMES.BOOKINGS, "bookingId", booking.bookingId, {
        status: "PENDING_ASSIGNMENT",
        assignedDriverId: "",
        assignedDriverName: "",
        assignedDriverMobile: "",
        statusHistoryJson: JSON.stringify(history),
        updatedAt: now
      });
    }
  });
  return assignDriver_(adminActor, { bookingId: payload.bookingId, driverId: payload.newDriverId, notes: payload.notes }, requestId);
}

function acceptAssignment_(driverActor, payload) {
  var driver = authorizeRole_(driverActor, ["DRIVER"]);
  return withScriptLock_(function () {
    var assignments = readAllRows_(SHEET_NAMES.BOOKING_ASSIGNMENTS);
    var assignment = null;
    for (var i = 0; i < assignments.length; i++) {
      if (assignments[i].assignmentId === payload.assignmentId) {
        assignment = assignments[i];
        break;
      }
    }
    if (!assignment) throw createAppError_("Assignment not found", 404, "NOT_FOUND");
    if (assignment.driverId !== driver.driverId) throw createAppError_("Forbidden", 403, "FORBIDDEN");
    if (assignment.status !== "PENDING_RESPONSE") throw createAppError_("Assignment is already " + assignment.status, 400);

    var booking = getBooking_(driverActor, { bookingId: assignment.bookingId });
    assertValidBookingTransition_(booking.status, "DRIVER_ACCEPTED");

    var now = new Date().toISOString();
    var updatedAsg = updateRowByKey_(SHEET_NAMES.BOOKING_ASSIGNMENTS, "assignmentId", assignment.assignmentId, {
      status: "ACCEPTED",
      respondedAt: now
    });

    var history = booking.statusHistory || [];
    history.push({ status: "DRIVER_ACCEPTED", changedAt: now, changedByUserId: driver.userId, changedByRole: "DRIVER", note: "Driver accepted assignment" });

    var updatedBooking = updateRowByKey_(SHEET_NAMES.BOOKINGS, "bookingId", booking.bookingId, {
      status: "DRIVER_ACCEPTED",
      statusHistoryJson: JSON.stringify(history),
      updatedAt: now
    });

    updateRowByKey_(SHEET_NAMES.DRIVERS, "driverId", driver.driverId, {
      availabilityStatus: "ASSIGNED",
      updatedAt: now
    });

    return { booking: hydrateBooking_(updatedBooking), assignment: updatedAsg };
  });
}

function rejectAssignment_(driverActor, payload) {
  var driver = authorizeRole_(driverActor, ["DRIVER"]);
  return withScriptLock_(function () {
    var assignments = readAllRows_(SHEET_NAMES.BOOKING_ASSIGNMENTS);
    var assignment = null;
    for (var i = 0; i < assignments.length; i++) {
      if (assignments[i].assignmentId === payload.assignmentId) {
        assignment = assignments[i];
        break;
      }
    }
    if (!assignment) throw createAppError_("Assignment not found", 404, "NOT_FOUND");
    if (assignment.driverId !== driver.driverId) throw createAppError_("Forbidden", 403, "FORBIDDEN");
    if (assignment.status !== "PENDING_RESPONSE") throw createAppError_("Assignment is already " + assignment.status, 400);

    var booking = getBooking_(driverActor, { bookingId: assignment.bookingId });
    var now = new Date().toISOString();
    var updatedAsg = updateRowByKey_(SHEET_NAMES.BOOKING_ASSIGNMENTS, "assignmentId", assignment.assignmentId, {
      status: "REJECTED",
      rejectionReason: payload.reason,
      notes: payload.notes || "",
      respondedAt: now
    });

    var history = booking.statusHistory || [];
    history.push({ status: "PENDING_ASSIGNMENT", changedAt: now, changedByUserId: driver.userId, changedByRole: "DRIVER", note: "Driver rejected (" + payload.reason + ")" });

    var updatedBooking = updateRowByKey_(SHEET_NAMES.BOOKINGS, "bookingId", booking.bookingId, {
      status: "PENDING_ASSIGNMENT",
      assignedDriverId: "",
      assignedDriverName: "",
      assignedDriverMobile: "",
      statusHistoryJson: JSON.stringify(history),
      updatedAt: now
    });

    updateRowByKey_(SHEET_NAMES.DRIVERS, "driverId", driver.driverId, {
      availabilityStatus: "AVAILABLE",
      updatedAt: now
    });

    return { booking: hydrateBooking_(updatedBooking), assignment: updatedAsg };
  });
}

function getAssignmentHistory_(actor, payload) {
  var verified = verifySession_(actor);
  var rows = readAllRows_(SHEET_NAMES.BOOKING_ASSIGNMENTS);
  if (verified.role === "DRIVER") {
    rows = rows.filter(function (a) { return a.driverId === verified.driverId; });
  }
  if (payload && payload.bookingId) {
    rows = rows.filter(function (a) { return a.bookingId === payload.bookingId; });
  }
  return rows.reverse();
}
