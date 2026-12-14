/**
 * Admin Reports, Dashboard Analytics, Service Areas, and Audit Logs
 */

function seedInitialServiceSettingsIfEmpty_() {
  var existing = readAllRows_(SHEET_NAMES.SYSTEM_SETTINGS);
  if (existing.length > 0) return;
  var now = new Date().toISOString();
  var defaultAreas = [
    { areaId: "AREA-NMK", city: "Namakkal", zones: ["Namakkal Bus Stand", "Trichy Main Road", "Sendamangalam", "Rasipuram", "Mohanur", "Kolli Hills Foothills"], active: true, nightSurchargeStartHour: 22, nightSurchargeEndHour: 6 },
    { areaId: "AREA-VLR", city: "Paramathi Velur", zones: ["Paramathi Velur Bypass", "Paramathi NH-44", "Kabilarmalai", "Jedarpalayam", "Solasiramani", "Pugalur (TNPL)"], active: true, nightSurchargeStartHour: 22, nightSurchargeEndHour: 6 }
  ];
  insertRow_(SHEET_NAMES.SYSTEM_SETTINGS, {
    key: "SERVICE_AREAS_JSON",
    value: JSON.stringify(defaultAreas),
    description: "Configured agency dispatch cities and zones",
    updatedAt: now
  });
}

function logAdminAction_(actor, action, entityType, entityId, beforeSummary, afterSummary, requestId) {
  insertRow_(SHEET_NAMES.AUDIT_LOGS, {
    auditId: generatePermanentId_("AUD"),
    actorUserId: actor ? actor.userId : "SYSTEM",
    actorRole: actor ? actor.role : "SYSTEM",
    action: action,
    entityType: entityType,
    entityId: entityId,
    beforeSummary: beforeSummary || "",
    afterSummary: afterSummary || "",
    requestId: requestId || "",
    createdAt: new Date().toISOString()
  });
}

function getCustomers_(adminActor) {
  authorizeRole_(adminActor, ["ADMIN"]);
  return readAllRows_(SHEET_NAMES.CUSTOMERS).map(hydrateCustomer_);
}

function getAuditLogs_(adminActor) {
  authorizeRole_(adminActor, ["ADMIN"]);
  return readAllRows_(SHEET_NAMES.AUDIT_LOGS).reverse();
}

function getServiceAreas_() {
  var rows = readAllRows_(SHEET_NAMES.SYSTEM_SETTINGS);
  for (var i = 0; i < rows.length; i++) {
    if (rows[i].key === "SERVICE_AREAS_JSON") {
      return safeParseJson_(rows[i].value, []);
    }
  }
  return [];
}

function toggleServiceArea_(adminActor, payload, requestId) {
  var admin = authorizeRole_(adminActor, ["ADMIN"]);
  var areas = getServiceAreas_();
  var target = null;
  for (var i = 0; i < areas.length; i++) {
    if (areas[i].areaId === payload.areaId) {
      areas[i].active = Boolean(payload.active);
      target = areas[i];
      break;
    }
  }
  if (!target) throw createAppError_("Service area not found", 404, "NOT_FOUND");
  updateRowByKey_(SHEET_NAMES.SYSTEM_SETTINGS, "key", "SERVICE_AREAS_JSON", {
    value: JSON.stringify(areas),
    updatedAt: new Date().toISOString()
  });
  logAdminAction_(admin, "TOGGLE_SERVICE_AREA", "ServiceArea", payload.areaId, "", "active=" + payload.active, requestId);
  return target;
}

function getAdminDashboard_(adminActor) {
  authorizeRole_(adminActor, ["ADMIN"]);
  var bookings = readAllRows_(SHEET_NAMES.BOOKINGS).map(hydrateBooking_).reverse();
  var drivers = readAllRows_(SHEET_NAMES.DRIVERS).map(hydrateDriver_);
  var payments = readAllRows_(SHEET_NAMES.PAYMENTS);
  var earnings = readAllRows_(SHEET_NAMES.DRIVER_EARNINGS);
  var today = new Date().toISOString().slice(0, 10);

  var availableDrivers = drivers.filter(function (d) {
    return d.registrationStatus === "APPROVED" && d.availabilityStatus === "AVAILABLE" && d.documentsValid;
  });

  var totalRevenue = 0;
  for (var p = 0; p < payments.length; p++) {
    if (payments[p].status === "PAID") totalRevenue += Number(payments[p].amount || 0);
  }
  var agencyCommission = 0;
  var pendingPayouts = 0;
  for (var e = 0; e < earnings.length; e++) {
    agencyCommission += Number(earnings[e].agencyCommission || 0);
    if (earnings[e].paymentStatus === "PENDING") pendingPayouts += Number(earnings[e].netEarning || 0);
  }

  var statusMap = {};
  var tripTypeMap = {};
  var dateMap = {};
  var todaysBookings = 0;
  var activeTrips = 0;
  var pendingAssignments = 0;
  var completedTrips = 0;

  for (var b = 0; b < bookings.length; b++) {
    var bk = bookings[b];
    if (bk.pickupDate === today || String(bk.createdAt).slice(0, 10) === today) todaysBookings++;
    if (["DRIVER_EN_ROUTE", "DRIVER_ARRIVED", "TRIP_STARTED", "TRIP_IN_PROGRESS"].indexOf(bk.status) !== -1) activeTrips++;
    if (["PENDING_ASSIGNMENT", "BOOKING_RECEIVED", "NO_DRIVER_AVAILABLE"].indexOf(bk.status) !== -1) pendingAssignments++;
    if (["TRIP_COMPLETED", "PAYMENT_PENDING", "PAYMENT_COMPLETED"].indexOf(bk.status) !== -1) completedTrips++;

    statusMap[bk.status] = (statusMap[bk.status] || 0) + 1;
    tripTypeMap[bk.tripType] = (tripTypeMap[bk.tripType] || 0) + 1;
    if (!dateMap[bk.pickupDate]) dateMap[bk.pickupDate] = { bookings: 0, revenue: 0 };
    dateMap[bk.pickupDate].bookings++;
    dateMap[bk.pickupDate].revenue += Number((bk.fareBreakdown && bk.fareBreakdown.grossTotal) || 0);
  }

  return {
    kpis: {
      todaysBookings: todaysBookings,
      activeTrips: activeTrips,
      pendingAssignments: pendingAssignments,
      availableDrivers: availableDrivers.length,
      completedTrips: completedTrips,
      totalRevenue: totalRevenue,
      agencyCommission: agencyCommission,
      pendingPayouts: pendingPayouts
    },
    bookingsOverTime: Object.keys(dateMap).sort().map(function (d) {
      return { date: d, bookings: dateMap[d].bookings, revenue: dateMap[d].revenue };
    }),
    statusBreakdown: Object.keys(statusMap).map(function (k) { return { status: k, count: statusMap[k] }; }),
    tripTypeBreakdown: Object.keys(tripTypeMap).map(function (k) { return { tripType: k, count: tripTypeMap[k] }; }),
    driverPerformance: drivers.map(function (d) {
      return { driverId: d.driverId, name: d.fullName, trips: d.totalTrips, rating: d.rating, acceptanceRate: d.acceptanceRate };
    }),
    recentBookings: bookings.slice(0, 8),
    availableDrivers: availableDrivers,
    upcomingBookings: bookings.filter(function (bk) {
      return ["PENDING_ASSIGNMENT", "DRIVER_ASSIGNED", "DRIVER_ACCEPTED"].indexOf(bk.status) !== -1;
    }).slice(0, 6)
  };
}
