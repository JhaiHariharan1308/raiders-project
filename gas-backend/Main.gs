/**
 * Google Apps Script Web App Entrypoints (doGet / doPost)
 * All requests require server-side API_SECRET authentication.
 */

function doGet(e) {
  return jsonOk_({
    service: "DRIVARZ Acting Driver Agency Backend",
    status: "ONLINE",
    message: "Use authenticated POST RPC calls from the Next.js server layer."
  });
}

function doPost(e) {
  var requestId = null;
  try {
    if (!e || !e.postData || !e.postData.contents) {
      throw createAppError_("Empty request body", 400, "EMPTY_BODY");
    }

    var body = JSON.parse(e.postData.contents);
    requestId = body.requestId || generatePermanentId_("REQ");

    assertAuthorizedApiRequest_(body);
    enforceRateLimit_(body.action || "global", 240);

    var action = String(body.action || "");
    var actor = body.actor || null;
    var payload = body.payload || {};

    var result;
    switch (action) {
      // Auth & Users
      case "authenticateUser":
        result = authenticateUser_(payload);
        break;
      case "logout":
        result = logout_(actor);
        break;
      case "registerCustomer":
        result = registerCustomer_(payload);
        break;
      case "registerDriver":
        result = registerDriver_(payload);
        break;
      case "getProfile":
        result = getProfile_(payload);
        break;
      case "getUserById":
        result = getUserById_(payload);
        break;
      case "updateProfile":
        result = updateProfile_(actor, payload);
        break;

      // Drivers
      case "getDrivers":
        result = getDrivers_(actor);
        break;
      case "getDriver":
        result = getDriver_(actor, payload);
        break;
      case "approveDriver":
        result = updateDriverStatus_(actor, { driverId: payload.driverId, status: "APPROVED", notes: payload.notes }, requestId);
        break;
      case "rejectDriver":
        result = updateDriverStatus_(actor, { driverId: payload.driverId, status: "REJECTED", notes: payload.notes }, requestId);
        break;
      case "suspendDriver":
        result = updateDriverStatus_(actor, { driverId: payload.driverId, status: "SUSPENDED", notes: payload.notes }, requestId);
        break;
      case "updateDriverStatus":
        result = updateDriverStatus_(actor, payload, requestId);
        break;
      case "updateAvailability":
        result = updateAvailability_(actor, payload);
        break;
      case "reviewDriverDocument":
        result = reviewDriverDocument_(actor, payload, requestId);
        break;
      case "getEligibleDrivers":
        result = getEligibleDrivers_(actor, payload);
        break;

      // Bookings
      case "createBooking":
        result = createBooking_(actor, payload);
        break;
      case "getBookings":
        result = getBookings_(actor);
        break;
      case "getBooking":
        result = getBooking_(actor, payload);
        break;
      case "cancelBooking":
        result = cancelBooking_(actor, payload, requestId);
        break;

      // Assignments
      case "assignDriver":
        result = assignDriver_(actor, payload, requestId);
        break;
      case "reassignDriver":
        result = reassignDriver_(actor, payload, requestId);
        break;
      case "acceptAssignment":
        result = acceptAssignment_(actor, payload);
        break;
      case "rejectAssignment":
        result = rejectAssignment_(actor, payload);
        break;
      case "getAssignmentHistory":
        result = getAssignmentHistory_(actor, payload);
        break;

      // Trips
      case "driverEnRoute":
        result = performTripAction_(actor, Object.assign({}, payload, { action: "EN_ROUTE" }));
        break;
      case "driverArrived":
        result = performTripAction_(actor, Object.assign({}, payload, { action: "ARRIVED" }));
        break;
      case "startTrip":
        result = performTripAction_(actor, Object.assign({}, payload, { action: "START_TRIP" }));
        break;
      case "completeTrip":
        result = performTripAction_(actor, Object.assign({}, payload, { action: "COMPLETE_TRIP" }));
        break;
      case "getTripHistory":
        result = getTripHistory_(actor);
        break;
      case "getFleetLocations":
        result = getFleetLocations_(actor, payload);
        break;
      case "updateDriverLocation":
        result = updateDriverLocation_(actor, payload);
        break;
      case "rateBooking":
        result = rateBooking_(actor, payload);
        break;

      // Finance
      case "getPricingRules":
        result = getPricingRules_();
        break;
      case "updatePricingRule":
        result = updatePricingRule_(actor, payload, requestId);
        break;
      case "calculateFare":
        result = calculateFareBackend_(payload);
        break;
      case "getPayments":
        result = getPayments_(actor);
        break;
      case "updatePaymentStatus":
        result = updatePaymentStatus_(actor, payload, requestId);
        break;
      case "getDriverEarnings":
        result = getDriverEarnings_(actor, payload);
        break;
      case "getPayouts":
        result = getPayouts_(actor, payload);
        break;
      case "approvePayout":
        result = approvePayout_(actor, payload, requestId);
        break;

      // Notifications & Support
      case "getNotifications":
        result = getNotifications_(actor);
        break;
      case "markNotificationRead":
        result = markNotificationRead_(actor, payload);
        break;
      case "createSupportTicket":
        result = createSupportTicket_(actor, payload);
        break;
      case "getSupportTickets":
        result = getSupportTickets_(actor);
        break;
      case "updateSupportTicket":
        result = updateSupportTicket_(actor, payload, requestId);
        break;

      // Admin Reports & Settings
      case "getCustomers":
        result = getCustomers_(actor);
        break;
      case "getServiceAreas":
        result = getServiceAreas_();
        break;
      case "toggleServiceArea":
        result = toggleServiceArea_(actor, payload, requestId);
        break;
      case "getAuditLogs":
        result = getAuditLogs_(actor);
        break;
      case "getAdminDashboard":
        result = getAdminDashboard_(actor);
        break;

      default:
        throw createAppError_("Unknown action: " + action, 400, "UNKNOWN_ACTION");
    }

    return jsonOk_(result, requestId);
  } catch (err) {
    return jsonError_(err, requestId);
  }
}
