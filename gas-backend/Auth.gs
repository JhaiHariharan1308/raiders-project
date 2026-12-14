/**
 * Authentication, PBKDF2-HMAC-SHA256 Password Verification, and Role Authorization
 */

function pbkdf2Sha256Hex_(password, saltHexOrStr, iterations) {
  var passBytes = Utilities.newBlob(String(password), "UTF-8").getBytes();
  var saltBytes = Utilities.newBlob(String(saltHexOrStr), "UTF-8").getBytes();
  // Block index 1 (big-endian 4 bytes)
  var blockInput = saltBytes.concat([0, 0, 0, 1]);
  var u = Utilities.computeHmacSha256Signature(blockInput, passBytes);
  var t = u.slice();
  var count = iterations || 10000;
  for (var i = 1; i < count; i++) {
    u = Utilities.computeHmacSha256Signature(u, passBytes);
    for (var j = 0; j < t.length; j++) {
      t[j] = t[j] ^ u[j];
    }
  }
  return t
    .map(function (b) {
      var unsigned = b < 0 ? b + 256 : b;
      return ("0" + unsigned.toString(16)).slice(-2);
    })
    .join("");
}

function createPasswordCredentials_(password) {
  var salt = Utilities.getUuid().replace(/-/g, "");
  var hash = pbkdf2Sha256Hex_(password, salt, 10000);
  return { salt: salt, hash: hash };
}

function authenticateUser_(payload) {
  enforceRateLimit_("login", 60);
  var identifier = String(payload.identifier || "").trim().toLowerCase();
  var password = String(payload.password || "");
  if (!identifier || !password) {
    throw createAppError_("Email/mobile and password are required", 400, "VALIDATION_ERROR");
  }
  var normalizedPhone = identifier.replace(/[\s-]/g, "");
  var users = readAllRows_(SHEET_NAMES.USERS);
  var matched = null;
  for (var i = 0; i < users.length; i++) {
    var u = users[i];
    if (
      String(u.email).toLowerCase() === identifier ||
      String(u.mobile).replace(/[\s-]/g, "") === normalizedPhone
    ) {
      matched = u;
      break;
    }
  }

  if (!matched) {
    throw createAppError_("Invalid credentials", 401, "INVALID_CREDENTIALS");
  }
  if (matched.accountStatus === "SUSPENDED") {
    throw createAppError_("Your account is suspended. Contact agency support.", 403, "ACCOUNT_SUSPENDED");
  }

  var computed = pbkdf2Sha256Hex_(password, matched.passwordSalt, 10000);
  if (!constantTimeEquals_(computed, String(matched.passwordHash))) {
    throw createAppError_("Invalid credentials", 401, "INVALID_CREDENTIALS");
  }

  updateRowByKey_(SHEET_NAMES.USERS, "userId", matched.userId, {
    lastLoginAt: new Date().toISOString()
  });

  var customerId = "";
  var driverId = "";
  if (matched.role === "CUSTOMER") {
    var customers = readAllRows_(SHEET_NAMES.CUSTOMERS);
    for (var c = 0; c < customers.length; c++) {
      if (customers[c].userId === matched.userId) {
        customerId = customers[c].customerId;
        break;
      }
    }
  } else if (matched.role === "DRIVER") {
    var drivers = readAllRows_(SHEET_NAMES.DRIVERS);
    for (var d = 0; d < drivers.length; d++) {
      if (drivers[d].userId === matched.userId) {
        driverId = drivers[d].driverId;
        break;
      }
    }
  }

  return {
    userId: matched.userId,
    role: matched.role,
    fullName: matched.fullName,
    email: matched.email,
    mobile: matched.mobile,
    customerId: customerId || undefined,
    driverId: driverId || undefined
  };
}

function verifySession_(actor) {
  if (!actor || !actor.userId || !actor.role) {
    throw createAppError_("Authentication required", 401, "AUTH_REQUIRED");
  }
  var users = readAllRows_(SHEET_NAMES.USERS);
  for (var i = 0; i < users.length; i++) {
    if (users[i].userId === actor.userId) {
      if (users[i].accountStatus === "SUSPENDED") {
        throw createAppError_("Account suspended", 403, "ACCOUNT_SUSPENDED");
      }
      // Never trust frontend role claim: verify role from Users sheet!
      return {
        userId: users[i].userId,
        role: users[i].role,
        fullName: users[i].fullName,
        email: users[i].email,
        mobile: users[i].mobile,
        customerId: actor.customerId,
        driverId: actor.driverId
      };
    }
  }
  throw createAppError_("Invalid session user", 401, "INVALID_SESSION");
}

function authorizeRole_(actor, allowedRoles) {
  var verified = verifySession_(actor);
  if (allowedRoles.indexOf(verified.role) === -1) {
    throw createAppError_("Forbidden for role " + verified.role, 403, "FORBIDDEN");
  }
  return verified;
}

function logout_(actor) {
  if (actor && actor.userId) {
    logAdminAction_(actor, "LOGOUT", "User", actor.userId, "", "User logged out", "");
  }
  return { loggedOut: true };
}
