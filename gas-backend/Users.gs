/**
 * User Registration, Profile Management, and Restricted Drive Document Storage
 */

function registerCustomer_(payload) {
  return withScriptLock_(function () {
    var email = String(payload.email || "").trim().toLowerCase();
    var mobile = String(payload.mobile || "").trim();
    var fullName = String(payload.fullName || "").trim();
    var city = String(payload.city || "Namakkal").trim();
    var password = String(payload.password || "");

    if (!email || !mobile || !fullName || password.length < 8) {
      throw createAppError_("Invalid registration input", 400, "VALIDATION_ERROR");
    }

    var phoneNorm = mobile.replace(/[\s-]/g, "");
    var users = readAllRows_(SHEET_NAMES.USERS);
    for (var i = 0; i < users.length; i++) {
      if (
        String(users[i].email).toLowerCase() === email ||
        String(users[i].mobile).replace(/[\s-]/g, "") === phoneNorm
      ) {
        throw createAppError_("Account already exists for this email or mobile", 409, "DUPLICATE_ACCOUNT");
      }
    }

    var now = new Date().toISOString();
    var creds = createPasswordCredentials_(password);
    var userId = generatePermanentId_("USR");
    var customerId = generatePermanentId_("CUS");

    insertRow_(SHEET_NAMES.USERS, {
      userId: userId,
      role: "CUSTOMER",
      fullName: fullName,
      mobile: mobile,
      email: email,
      passwordHash: creds.hash,
      passwordSalt: creds.salt,
      accountStatus: "ACTIVE",
      createdAt: now,
      updatedAt: now,
      lastLoginAt: now
    });

    insertRow_(SHEET_NAMES.CUSTOMERS, {
      customerId: customerId,
      userId: userId,
      fullName: fullName,
      mobile: mobile,
      email: email,
      city: city,
      defaultVehicleCategory: "SEDAN",
      defaultTransmission: "AUTOMATIC",
      savedLocationsJson: "[]",
      totalBookings: 0,
      createdAt: now,
      updatedAt: now
    });

    return {
      userId: userId,
      role: "CUSTOMER",
      fullName: fullName,
      email: email,
      mobile: mobile,
      customerId: customerId
    };
  });
}

function createRestrictedDriverDocPlaceholder_(driverId, docType, fileName) {
  var cfg = getScriptConfig_();
  var driveFileId = "restricted-drive-ref-" + generatePermanentId_("DOCF");
  var note = "Restricted Drive folder required";

  if (cfg.restrictedDocsFolderId) {
    try {
      var folder = DriveApp.getFolderById(cfg.restrictedDocsFolderId);
      // Enforce private access: no public link sharing
      folder.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE);
      var metadataFile = folder.createFile(
        driverId + "_" + docType + "_" + fileName + ".meta.txt",
        "Driver: " + driverId + "\nDocType: " + docType + "\nUploadedFileName: " + fileName + "\nAccess: RESTRICTED",
        MimeType.PLAIN_TEXT
      );
      metadataFile.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE);
      driveFileId = metadataFile.getId();
      note = "Stored in restricted Google Drive folder (Private access)";
    } catch (e) {
      note = "Folder reference recorded; verify RESTRICTED_DOCS_FOLDER_ID permissions";
    }
  }
  return { driveFileId: driveFileId, note: note };
}

function registerDriver_(payload) {
  return withScriptLock_(function () {
    var email = String(payload.email || "").trim().toLowerCase();
    var mobile = String(payload.mobile || "").trim();
    var fullName = String(payload.fullName || "").trim();
    var password = String(payload.password || "");

    if (!email || !mobile || !fullName || password.length < 8) {
      throw createAppError_("Invalid driver registration input", 400, "VALIDATION_ERROR");
    }

    var phoneNorm = mobile.replace(/[\s-]/g, "");
    var users = readAllRows_(SHEET_NAMES.USERS);
    for (var i = 0; i < users.length; i++) {
      if (
        String(users[i].email).toLowerCase() === email ||
        String(users[i].mobile).replace(/[\s-]/g, "") === phoneNorm
      ) {
        throw createAppError_("Account already exists for this email or mobile", 409, "DUPLICATE_ACCOUNT");
      }
    }

    var now = new Date().toISOString();
    var creds = createPasswordCredentials_(password);
    var userId = generatePermanentId_("USR");
    var driverId = generatePermanentId_("DRV");

    insertRow_(SHEET_NAMES.USERS, {
      userId: userId,
      role: "DRIVER",
      fullName: fullName,
      mobile: mobile,
      email: email,
      passwordHash: creds.hash,
      passwordSalt: creds.salt,
      accountStatus: "PENDING",
      createdAt: now,
      updatedAt: now,
      lastLoginAt: now
    });

    var driverRecord = {
      driverId: driverId,
      userId: userId,
      fullName: fullName,
      mobile: mobile,
      email: email,
      dateOfBirth: payload.dateOfBirth || "",
      address: payload.address || "",
      city: payload.city || "Namakkal",
      experienceYears: Number(payload.experienceYears || 1),
      licenceNumber: String(payload.licenceNumber || "").toUpperCase(),
      licenceExpiryDate: payload.licenceExpiryDate || "",
      emergencyContactName: payload.emergencyContactName || "",
      emergencyContactPhone: payload.emergencyContactPhone || "",
      registrationStatus: "UNDER_REVIEW",
      availabilityStatus: "OFFLINE",
      rating: 0,
      totalTrips: 0,
      acceptanceRate: 100,
      serviceAreasJson: JSON.stringify(payload.serviceAreas || []),
      languagesJson: JSON.stringify(payload.languages || []),
      manualTransmission: Boolean(payload.manualTransmission),
      automaticTransmission: Boolean(payload.automaticTransmission),
      vehicleCategoriesJson: JSON.stringify(payload.vehicleCategories || []),
      documentsValid: false,
      joinedAt: now,
      updatedAt: now,
      verificationNotes: "Submitted online onboarding application."
    };
    insertRow_(SHEET_NAMES.DRIVERS, driverRecord);

    insertRow_(SHEET_NAMES.DRIVER_SKILLS, {
      skillId: generatePermanentId_("SKL"),
      driverId: driverId,
      vehicleCategoriesJson: driverRecord.vehicleCategoriesJson,
      manualTransmission: driverRecord.manualTransmission,
      automaticTransmission: driverRecord.automaticTransmission,
      luxuryCarCertified: (payload.vehicleCategories || []).indexOf("LUXURY") !== -1,
      outstationExperienced: Number(payload.experienceYears || 0) >= 3,
      nightDrivingCertified: true,
      languagesJson: driverRecord.languagesJson,
      serviceAreasJson: driverRecord.serviceAreasJson
    });

    var docs = payload.documents || {};
    var docPairs = [
      ["PROFILE_PHOTO", docs.profilePhotoName],
      ["LICENCE_FRONT", docs.licenceFrontName],
      ["LICENCE_BACK", docs.licenceBackName],
      ["ADDRESS_PROOF", docs.addressProofName],
      ["OTHER", docs.otherDocumentName]
    ];
    for (var d = 0; d < docPairs.length; d++) {
      if (docPairs[d][1]) {
        var stored = createRestrictedDriverDocPlaceholder_(driverId, docPairs[d][0], docPairs[d][1]);
        insertRow_(SHEET_NAMES.DRIVER_DOCUMENTS, {
          documentId: generatePermanentId_("DOC"),
          driverId: driverId,
          documentType: docPairs[d][0],
          fileName: docPairs[d][1],
          driveFileId: stored.driveFileId,
          restrictedAccessNote: stored.note,
          verificationStatus: "PENDING",
          uploadedAt: now,
          reviewedBy: "",
          reviewedAt: "",
          rejectionReason: ""
        });
      }
    }

    return {
      user: {
        userId: userId,
        role: "DRIVER",
        fullName: fullName,
        email: email,
        mobile: mobile,
        driverId: driverId
      },
      driver: hydrateDriver_(driverRecord)
    };
  });
}

function getUserById_(payload) {
  var users = readAllRows_(SHEET_NAMES.USERS);
  for (var i = 0; i < users.length; i++) {
    if (users[i].userId === payload.userId) {
      return users[i];
    }
  }
  return null;
}

function getProfile_(payload) {
  if (payload.role === "CUSTOMER" && payload.customerId) {
    var customers = readAllRows_(SHEET_NAMES.CUSTOMERS);
    for (var i = 0; i < customers.length; i++) {
      if (customers[i].customerId === payload.customerId) {
        return hydrateCustomer_(customers[i]);
      }
    }
  }
  return null;
}

function updateProfile_(actor, payload) {
  var verified = verifySession_(actor);
  var now = new Date().toISOString();
  if (payload.role === "CUSTOMER") {
    if (verified.role === "CUSTOMER" && verified.customerId !== payload.customerId) {
      throw createAppError_("Forbidden", 403, "FORBIDDEN");
    }
    var patch = payload.patch || {};
    var nextPatch = { updatedAt: now };
    if (patch.fullName) nextPatch.fullName = patch.fullName;
    if (patch.mobile) nextPatch.mobile = patch.mobile;
    if (patch.city) nextPatch.city = patch.city;
    if (patch.defaultVehicleCategory) nextPatch.defaultVehicleCategory = patch.defaultVehicleCategory;
    if (patch.defaultTransmission) nextPatch.defaultTransmission = patch.defaultTransmission;
    if (patch.savedLocations) nextPatch.savedLocationsJson = JSON.stringify(patch.savedLocations);
    var updated = updateRowByKey_(SHEET_NAMES.CUSTOMERS, "customerId", payload.customerId, nextPatch);
    if (!updated) throw createAppError_("Customer not found", 404, "NOT_FOUND");
    return hydrateCustomer_(updated);
  }
  if (payload.role === "DRIVER") {
    if (verified.role === "DRIVER" && verified.driverId !== payload.driverId) {
      throw createAppError_("Forbidden", 403, "FORBIDDEN");
    }
    var dPatch = payload.patch || {};
    var nextDPatch = { updatedAt: now };
    if (dPatch.address) nextDPatch.address = dPatch.address;
    if (dPatch.city) nextDPatch.city = dPatch.city;
    if (dPatch.emergencyContactName) nextDPatch.emergencyContactName = dPatch.emergencyContactName;
    if (dPatch.emergencyContactPhone) nextDPatch.emergencyContactPhone = dPatch.emergencyContactPhone;
    if (dPatch.serviceAreas) nextDPatch.serviceAreasJson = JSON.stringify(dPatch.serviceAreas);
    if (dPatch.languages) nextDPatch.languagesJson = JSON.stringify(dPatch.languages);
    var updatedDriver = updateRowByKey_(SHEET_NAMES.DRIVERS, "driverId", payload.driverId, nextDPatch);
    if (!updatedDriver) throw createAppError_("Driver not found", 404, "NOT_FOUND");
    return hydrateDriver_(updatedDriver);
  }
  throw createAppError_("Unsupported profile role", 400);
}

function hydrateCustomer_(row) {
  return {
    customerId: row.customerId,
    userId: row.userId,
    fullName: row.fullName,
    mobile: row.mobile,
    email: row.email,
    city: row.city,
    defaultVehicleCategory: row.defaultVehicleCategory || "SEDAN",
    defaultTransmission: row.defaultTransmission || "AUTOMATIC",
    savedLocations: safeParseJson_(row.savedLocationsJson, []),
    totalBookings: Number(row.totalBookings || 0),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt
  };
}
