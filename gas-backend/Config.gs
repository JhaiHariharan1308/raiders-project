/**
 * DRIVARZ — Google Apps Script Backend Configuration & Security Helpers
 *
 * Required Script Properties (File -> Project Settings -> Script Properties):
 *   - SPREADSHEET_ID: ID of the "DRIVARZ_AGENCY_DATABASE" Google Sheet
 *   - API_SECRET: Shared secret (>= 32 chars) matching APPS_SCRIPT_API_SECRET in Next.js
 *   - RESTRICTED_DOCS_FOLDER_ID: Google Drive Folder ID with restricted IAM for driver documents
 *   - EMAIL_NOTIFICATIONS_ENABLED: "true" | "false"
 */

var SHEET_NAMES = {
  USERS: "Users",
  CUSTOMERS: "Customers",
  DRIVERS: "Drivers",
  DRIVER_DOCUMENTS: "Driver_Documents",
  DRIVER_SKILLS: "Driver_Skills",
  BOOKINGS: "Bookings",
  BOOKING_ASSIGNMENTS: "Booking_Assignments",
  TRIPS: "Trips",
  DRIVER_LOCATIONS: "Driver_Locations",
  PAYMENTS: "Payments",
  DRIVER_EARNINGS: "Driver_Earnings",
  DRIVER_PAYOUTS: "Driver_Payouts",
  PRICING_RULES: "Pricing_Rules",
  NOTIFICATIONS: "Notifications",
  SUPPORT_TICKETS: "Support_Tickets",
  RATINGS: "Ratings",
  AUDIT_LOGS: "Audit_Logs",
  EMERGENCY_EVENTS: "Emergency_Events",
  SYSTEM_SETTINGS: "System_Settings"
};

function getScriptConfig_() {
  var props = PropertiesService.getScriptProperties();
  return {
    spreadsheetId: props.getProperty("SPREADSHEET_ID") || "",
    apiSecret: props.getProperty("API_SECRET") || "",
    restrictedDocsFolderId: props.getProperty("RESTRICTED_DOCS_FOLDER_ID") || "",
    emailNotificationsEnabled: props.getProperty("EMAIL_NOTIFICATIONS_ENABLED") === "true"
  };
}

function assertAuthorizedApiRequest_(body) {
  var cfg = getScriptConfig_();
  if (!cfg.apiSecret || cfg.apiSecret.length < 16) {
    throw createAppError_("Server API_SECRET is not configured in Script Properties", 500, "MISCONFIGURED_BACKEND");
  }
  var supplied = body && body.apiSecret ? String(body.apiSecret) : "";
  if (!constantTimeEquals_(supplied, cfg.apiSecret)) {
    throw createAppError_("Unauthorized API caller", 401, "UNAUTHORIZED_CALLER");
  }
}

function enforceRateLimit_(key, maxPerMinute) {
  var cache = CacheService.getScriptCache();
  var bucketKey = "rl_" + key + "_" + Math.floor(Date.now() / 60000);
  var current = Number(cache.get(bucketKey) || "0");
  if (current >= (maxPerMinute || 120)) {
    throw createAppError_("Rate limit exceeded. Please retry shortly.", 429, "RATE_LIMITED");
  }
  cache.put(bucketKey, String(current + 1), 65);
}

function withScriptLock_(fn) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    return fn();
  } finally {
    lock.releaseLock();
  }
}

function constantTimeEquals_(a, b) {
  if (typeof a !== "string" || typeof b !== "string") return false;
  if (a.length !== b.length) return false;
  var diff = 0;
  for (var i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function generatePermanentId_(prefix) {
  var uuidPart = Utilities.getUuid().replace(/-/g, "").slice(0, 10).toUpperCase();
  return prefix + "-" + uuidPart;
}

function createAppError_(message, statusCode, code) {
  var err = new Error(message);
  err.statusCode = statusCode || 400;
  err.code = code || "BAD_REQUEST";
  return err;
}

function jsonOk_(data, requestId) {
  return ContentService.createTextOutput(
    JSON.stringify({ ok: true, requestId: requestId || null, data: data })
  ).setMimeType(ContentService.MimeType.JSON);
}

function jsonError_(err, requestId) {
  return ContentService.createTextOutput(
    JSON.stringify({
      ok: false,
      requestId: requestId || null,
      error: {
        message: err && err.message ? err.message : "Unexpected backend error",
        code: err && err.code ? err.code : "INTERNAL_ERROR",
        statusCode: err && err.statusCode ? err.statusCode : 500
      }
    })
  ).setMimeType(ContentService.MimeType.JSON);
}
