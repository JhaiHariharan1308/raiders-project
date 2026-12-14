/**
 * Google Sheets Database Layer for DRIVARZ_AGENCY_DATABASE
 */

var SHEET_SCHEMAS = {
  Users: ["userId", "role", "fullName", "mobile", "email", "passwordHash", "passwordSalt", "accountStatus", "createdAt", "updatedAt", "lastLoginAt"],
  Customers: ["customerId", "userId", "fullName", "mobile", "email", "city", "defaultVehicleCategory", "defaultTransmission", "savedLocationsJson", "totalBookings", "createdAt", "updatedAt"],
  Drivers: ["driverId", "userId", "fullName", "mobile", "email", "dateOfBirth", "address", "city", "experienceYears", "licenceNumber", "licenceExpiryDate", "emergencyContactName", "emergencyContactPhone", "registrationStatus", "availabilityStatus", "rating", "totalTrips", "acceptanceRate", "serviceAreasJson", "languagesJson", "manualTransmission", "automaticTransmission", "vehicleCategoriesJson", "documentsValid", "joinedAt", "updatedAt", "verificationNotes"],
  Driver_Documents: ["documentId", "driverId", "documentType", "fileName", "driveFileId", "restrictedAccessNote", "verificationStatus", "uploadedAt", "reviewedBy", "reviewedAt", "rejectionReason"],
  Driver_Skills: ["skillId", "driverId", "vehicleCategoriesJson", "manualTransmission", "automaticTransmission", "luxuryCarCertified", "outstationExperienced", "nightDrivingCertified", "languagesJson", "serviceAreasJson"],
  Bookings: ["bookingId", "bookingNumber", "customerId", "customerName", "customerMobile", "customerEmail", "pickupAddress", "pickupLandmark", "pickupLatitude", "pickupLongitude", "pickupDate", "pickupTime", "dropAddress", "dropLandmark", "dropLatitude", "dropLongitude", "tripType", "vehicleCategory", "transmissionType", "estimatedHours", "estimatedDistanceKm", "passengers", "extraStopsJson", "specialInstructions", "serviceCity", "status", "statusHistoryJson", "assignedDriverId", "assignedDriverName", "assignedDriverMobile", "pickupOtp", "fareBreakdownJson", "paymentStatus", "paymentMethod", "cancellationReason", "cancelledBy", "createdAt", "updatedAt"],
  Booking_Assignments: ["assignmentId", "bookingId", "bookingNumber", "driverId", "driverName", "assignedByUserId", "status", "assignedAt", "respondedAt", "rejectionReason", "notes"],
  Trips: ["tripId", "bookingId", "bookingNumber", "driverId", "customerId", "enRouteAt", "arrivedAt", "otpVerifiedAt", "startedAt", "completedAt", "startLocation", "endLocation", "actualDurationMinutes", "actualDistanceKm", "status", "notes"],
  Driver_Locations: ["locationId", "driverId", "bookingId", "latitude", "longitude", "recordedAt"],
  Payments: ["paymentId", "bookingId", "bookingNumber", "customerId", "customerName", "amount", "method", "status", "transactionRef", "paidAt", "createdAt", "updatedAt"],
  Driver_Earnings: ["earningId", "driverId", "driverName", "bookingId", "bookingNumber", "grossFare", "agencyCommission", "netEarning", "paymentStatus", "payoutId", "settlementDate", "createdAt"],
  Driver_Payouts: ["payoutId", "driverId", "driverName", "totalAmount", "earningIdsJson", "status", "payoutMethod", "referenceNumber", "approvedBy", "approvedAt", "createdAt"],
  Pricing_Rules: ["ruleId", "name", "tripType", "vehicleCategory", "baseFare", "perHourRate", "perKmRate", "includedHours", "includedKm", "nightChargeFlat", "outstationPerDayAllowance", "extraStopCharge", "waitingChargePer15Min", "taxPercent", "convenienceFee", "commissionPercent", "cancellationFeeBeforeAssign", "cancellationFeeAfterAssign", "cancellationFeeEnRoute", "cancellationFeeArrived", "active", "updatedAt"],
  Notifications: ["notificationId", "recipientUserId", "recipientRole", "type", "title", "message", "bookingId", "channel", "read", "createdAt"],
  Support_Tickets: ["ticketId", "ticketNumber", "createdByUserId", "createdByRole", "createdByName", "bookingId", "category", "subject", "description", "status", "priority", "messagesJson", "resolutionNotes", "assignedAdminId", "createdAt", "updatedAt"],
  Ratings: ["ratingId", "bookingId", "tripId", "customerId", "driverId", "score", "feedback", "createdAt"],
  Audit_Logs: ["auditId", "actorUserId", "actorRole", "action", "entityType", "entityId", "beforeSummary", "afterSummary", "requestId", "createdAt"],
  Emergency_Events: ["eventId", "bookingId", "driverId", "customerId", "severity", "description", "status", "createdAt", "resolvedAt"],
  System_Settings: ["key", "value", "description", "updatedAt"]
};

function getSpreadsheet_() {
  var cfg = getScriptConfig_();
  if (!cfg.spreadsheetId) {
    throw createAppError_("SPREADSHEET_ID Script Property is missing", 500, "MISSING_SPREADSHEET_ID");
  }
  return SpreadsheetApp.openById(cfg.spreadsheetId);
}

function setupDatabase() {
  var ss = getSpreadsheet_();
  var names = Object.keys(SHEET_SCHEMAS);
  for (var i = 0; i < names.length; i++) {
    var sheetName = names[i];
    var headers = SHEET_SCHEMAS[sheetName];
    var sheet = ss.getSheetByName(sheetName);
    if (!sheet) {
      sheet = ss.insertSheet(sheetName);
    }
    if (sheet.getLastRow() === 0) {
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
      sheet.setFrozenRows(1);
    }
  }
  seedInitialPricingRulesIfEmpty_();
  seedInitialServiceSettingsIfEmpty_();
  return { initialized: true, tabs: names.length };
}

function getSheet_(sheetName) {
  var ss = getSpreadsheet_();
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    throw createAppError_("Sheet not found: " + sheetName + ". Run setupDatabase() first.", 500, "SHEET_MISSING");
  }
  return sheet;
}

function readAllRows_(sheetName) {
  var sheet = getSheet_(sheetName);
  var lastRow = sheet.getLastRow();
  var lastCol = sheet.getLastColumn();
  if (lastRow <= 1 || lastCol === 0) return [];
  var values = sheet.getRange(1, 1, lastRow, lastCol).getValues();
  var headers = values[0];
  var rows = [];
  for (var r = 1; r < values.length; r++) {
    var obj = {};
    var empty = true;
    for (var c = 0; c < headers.length; c++) {
      var val = values[r][c];
      if (val !== "" && val !== null) empty = false;
      obj[headers[c]] = val;
    }
    if (!empty) rows.push(obj);
  }
  return rows;
}

function insertRow_(sheetName, record) {
  var sheet = getSheet_(sheetName);
  var headers = SHEET_SCHEMAS[sheetName];
  var rowValues = headers.map(function (h) {
    return record[h] !== undefined && record[h] !== null ? record[h] : "";
  });
  sheet.appendRow(rowValues);
  return record;
}

function updateRowByKey_(sheetName, keyColumn, keyValue, patch) {
  var sheet = getSheet_(sheetName);
  var headers = SHEET_SCHEMAS[sheetName];
  var keyIndex = headers.indexOf(keyColumn);
  if (keyIndex === -1) throw createAppError_("Unknown key column " + keyColumn, 500);
  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) return null;

  var range = sheet.getRange(1, 1, lastRow, headers.length);
  var values = range.getValues();
  for (var r = 1; r < values.length; r++) {
    if (String(values[r][keyIndex]) === String(keyValue)) {
      var updated = {};
      for (var c = 0; c < headers.length; c++) {
        var col = headers[c];
        var nextVal = patch.hasOwnProperty(col) ? patch[col] : values[r][c];
        values[r][c] = nextVal !== undefined && nextVal !== null ? nextVal : "";
        updated[col] = values[r][c];
      }
      sheet.getRange(r + 1, 1, 1, headers.length).setValues([values[r]]);
      return updated;
    }
  }
  return null;
}

function safeParseJson_(str, fallback) {
  if (!str) return fallback;
  try {
    return JSON.parse(str);
  } catch (e) {
    return fallback;
  }
}
