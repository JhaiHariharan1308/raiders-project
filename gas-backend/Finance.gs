/**
 * Pricing Rules, Backend Fare Calculation, Payments, Driver Earnings, and Payouts
 */

function seedInitialPricingRulesIfEmpty_() {
  var existing = readAllRows_(SHEET_NAMES.PRICING_RULES);
  if (existing.length > 0) return;
  var now = new Date().toISOString();
  var defaults = [
    { ruleId: "PRC-ONEWAY-SEDAN", name: "City One-Way (Standard / Sedan)", tripType: "ONE_WAY", vehicleCategory: "SEDAN", baseFare: 349, perHourRate: 180, perKmRate: 14, includedHours: 2, includedKm: 15, nightChargeFlat: 150, outstationPerDayAllowance: 400, extraStopCharge: 75, waitingChargePer15Min: 50, taxPercent: 5, convenienceFee: 29, commissionPercent: 20, cancellationFeeBeforeAssign: 0, cancellationFeeAfterAssign: 100, cancellationFeeEnRoute: 150, cancellationFeeArrived: 250, active: true, updatedAt: now },
    { ruleId: "PRC-ROUNDTRIP-SEDAN", name: "Round Trip (City / Airport)", tripType: "ROUND_TRIP", vehicleCategory: "SEDAN", baseFare: 499, perHourRate: 165, perKmRate: 12, includedHours: 4, includedKm: 30, nightChargeFlat: 150, outstationPerDayAllowance: 400, extraStopCharge: 75, waitingChargePer15Min: 50, taxPercent: 5, convenienceFee: 29, commissionPercent: 20, cancellationFeeBeforeAssign: 0, cancellationFeeAfterAssign: 100, cancellationFeeEnRoute: 175, cancellationFeeArrived: 250, active: true, updatedAt: now },
    { ruleId: "PRC-HOURLY-ANY", name: "Hourly Chauffeur Package", tripType: "HOURLY", vehicleCategory: "HATCHBACK", baseFare: 299, perHourRate: 170, perKmRate: 0, includedHours: 2, includedKm: 20, nightChargeFlat: 150, outstationPerDayAllowance: 400, extraStopCharge: 60, waitingChargePer15Min: 40, taxPercent: 5, convenienceFee: 25, commissionPercent: 20, cancellationFeeBeforeAssign: 0, cancellationFeeAfterAssign: 75, cancellationFeeEnRoute: 150, cancellationFeeArrived: 200, active: true, updatedAt: now },
    { ruleId: "PRC-OUTSTATION-SUV", name: "Outstation Multi-Day Driver", tripType: "OUTSTATION", vehicleCategory: "SUV", baseFare: 1199, perHourRate: 150, perKmRate: 8, includedHours: 12, includedKm: 150, nightChargeFlat: 250, outstationPerDayAllowance: 500, extraStopCharge: 100, waitingChargePer15Min: 60, taxPercent: 5, convenienceFee: 49, commissionPercent: 20, cancellationFeeBeforeAssign: 0, cancellationFeeAfterAssign: 200, cancellationFeeEnRoute: 300, cancellationFeeArrived: 400, active: true, updatedAt: now },
    { ruleId: "PRC-LUXURY-PREMIUM", name: "Luxury & Executive Car Specialist", tripType: "HOURLY", vehicleCategory: "LUXURY", baseFare: 699, perHourRate: 280, perKmRate: 16, includedHours: 2, includedKm: 20, nightChargeFlat: 250, outstationPerDayAllowance: 650, extraStopCharge: 120, waitingChargePer15Min: 90, taxPercent: 5, convenienceFee: 49, commissionPercent: 20, cancellationFeeBeforeAssign: 0, cancellationFeeAfterAssign: 150, cancellationFeeEnRoute: 250, cancellationFeeArrived: 350, active: true, updatedAt: now }
  ];
  for (var i = 0; i < defaults.length; i++) {
    insertRow_(SHEET_NAMES.PRICING_RULES, defaults[i]);
  }
}

function getPricingRules_() {
  var rows = readAllRows_(SHEET_NAMES.PRICING_RULES);
  return rows.map(function (r) {
    return {
      ruleId: r.ruleId,
      name: r.name,
      tripType: r.tripType,
      vehicleCategory: r.vehicleCategory,
      baseFare: Number(r.baseFare),
      perHourRate: Number(r.perHourRate),
      perKmRate: Number(r.perKmRate),
      includedHours: Number(r.includedHours),
      includedKm: Number(r.includedKm),
      nightChargeFlat: Number(r.nightChargeFlat),
      outstationPerDayAllowance: Number(r.outstationPerDayAllowance),
      extraStopCharge: Number(r.extraStopCharge),
      waitingChargePer15Min: Number(r.waitingChargePer15Min),
      taxPercent: Number(r.taxPercent),
      convenienceFee: Number(r.convenienceFee),
      commissionPercent: Number(r.commissionPercent),
      cancellationFeeBeforeAssign: Number(r.cancellationFeeBeforeAssign),
      cancellationFeeAfterAssign: Number(r.cancellationFeeAfterAssign),
      cancellationFeeEnRoute: Number(r.cancellationFeeEnRoute),
      cancellationFeeArrived: Number(r.cancellationFeeArrived),
      active: r.active === true || r.active === "true" || r.active === "TRUE",
      updatedAt: r.updatedAt
    };
  });
}

function updatePricingRule_(adminActor, payload, requestId) {
  var admin = authorizeRole_(adminActor, ["ADMIN"]);
  var rule = payload.rule;
  var updated = updateRowByKey_(SHEET_NAMES.PRICING_RULES, "ruleId", rule.ruleId, {
    baseFare: rule.baseFare,
    perHourRate: rule.perHourRate,
    perKmRate: rule.perKmRate,
    includedHours: rule.includedHours,
    includedKm: rule.includedKm,
    nightChargeFlat: rule.nightChargeFlat,
    outstationPerDayAllowance: rule.outstationPerDayAllowance,
    extraStopCharge: rule.extraStopCharge,
    waitingChargePer15Min: rule.waitingChargePer15Min,
    taxPercent: rule.taxPercent,
    convenienceFee: rule.convenienceFee,
    commissionPercent: rule.commissionPercent,
    cancellationFeeBeforeAssign: rule.cancellationFeeBeforeAssign,
    cancellationFeeAfterAssign: rule.cancellationFeeAfterAssign,
    cancellationFeeEnRoute: rule.cancellationFeeEnRoute,
    cancellationFeeArrived: rule.cancellationFeeArrived,
    active: rule.active,
    updatedAt: new Date().toISOString()
  });
  if (!updated) throw createAppError_("Pricing rule not found", 404, "NOT_FOUND");
  logAdminAction_(admin, "UPDATE_PRICING_RULE", "PricingRule", rule.ruleId, "", "commission=" + rule.commissionPercent + "%", requestId);
  return updated;
}

function calculateFareBackend_(input) {
  var rules = getPricingRules_().filter(function (r) { return r.active; });
  var rule = null;
  for (var i = 0; i < rules.length; i++) {
    if (rules[i].tripType === input.tripType && rules[i].vehicleCategory === input.vehicleCategory) {
      rule = rules[i];
      break;
    }
  }
  if (!rule) {
    for (var j = 0; j < rules.length; j++) {
      if (rules[j].tripType === input.tripType) {
        rule = rules[j];
        break;
      }
    }
  }
  if (!rule) rule = rules[0];

  var multMap = { HATCHBACK: 1.0, SEDAN: 1.05, MPV: 1.15, SUV: 1.2, LUXURY: 1.45 };
  var multiplier = rule.vehicleCategory === input.vehicleCategory ? 1 : (multMap[input.vehicleCategory] || 1);
  var hours = Math.max(1, Math.round(input.estimatedHours || 2));
  var km = Math.max(1, Math.round(input.estimatedDistanceKm || 10));

  var baseFare = Math.round(rule.baseFare * multiplier);
  var extraHours = Math.max(0, hours - rule.includedHours);
  var extraKm = Math.max(0, km - rule.includedKm);
  var hourlyCharge = (input.tripType === "HOURLY" || extraHours > 0) ? Math.round(extraHours * rule.perHourRate * multiplier) : 0;
  var distanceCharge = rule.perKmRate > 0 ? Math.round(extraKm * rule.perKmRate) : 0;
  var outstationDays = input.tripType === "OUTSTATION" ? Math.max(1, Math.ceil(hours / 24)) : 0;
  var durationCharge = input.tripType === "OUTSTATION" ? outstationDays * 250 : 0;
  var outstationCharges = input.tripType === "OUTSTATION" ? outstationDays * 300 : 0;
  var driverAllowance = input.tripType === "OUTSTATION" ? outstationDays * rule.outstationPerDayAllowance : 0;

  var hr = Number(String(input.pickupTime || "10:00").split(":")[0]);
  var nightCharges = (!isNaN(hr) && (hr >= 22 || hr < 6)) ? rule.nightChargeFlat : 0;
  var extraStopsCharge = Math.max(0, input.extraStopsCount || 0) * rule.extraStopCharge;
  var subtotal = baseFare + distanceCharge + durationCharge + hourlyCharge + nightCharges + outstationCharges + driverAllowance + extraStopsCharge;
  var taxes = Math.round((subtotal * rule.taxPercent) / 100);
  var convenienceFee = rule.convenienceFee;
  var grossTotal = subtotal + taxes + convenienceFee;
  var commissionBase = Math.max(0, grossTotal - taxes - convenienceFee);
  var agencyCommission = Math.round((commissionBase * rule.commissionPercent) / 100);
  var driverEarning = Math.max(0, commissionBase - agencyCommission);

  return {
    baseFare: baseFare,
    distanceCharge: distanceCharge,
    durationCharge: durationCharge,
    hourlyCharge: hourlyCharge,
    waitingCharges: 0,
    nightCharges: nightCharges,
    outstationCharges: outstationCharges,
    driverAllowance: driverAllowance,
    extraStopsCharge: extraStopsCharge,
    cancellationFee: 0,
    discount: 0,
    taxes: taxes,
    convenienceFee: convenienceFee,
    grossTotal: grossTotal,
    commissionRatePercent: rule.commissionPercent,
    agencyCommission: agencyCommission,
    driverEarning: driverEarning,
    currency: "INR"
  };
}

function createPaymentRecord_(booking) {
  var existing = readAllRows_(SHEET_NAMES.PAYMENTS);
  for (var i = 0; i < existing.length; i++) {
    if (existing[i].bookingId === booking.bookingId) return existing[i];
  }
  var now = new Date().toISOString();
  var rec = {
    paymentId: generatePermanentId_("PAY"),
    bookingId: booking.bookingId,
    bookingNumber: booking.bookingNumber,
    customerId: booking.customerId,
    customerName: booking.customerName,
    amount: booking.fareBreakdown.grossTotal,
    method: "UPI",
    status: "PENDING",
    transactionRef: "",
    paidAt: "",
    createdAt: now,
    updatedAt: now
  };
  return insertRow_(SHEET_NAMES.PAYMENTS, rec);
}

function calculateDriverEarnings_(booking, driver) {
  var existing = readAllRows_(SHEET_NAMES.DRIVER_EARNINGS);
  for (var i = 0; i < existing.length; i++) {
    if (existing[i].bookingId === booking.bookingId) return existing[i];
  }
  var now = new Date().toISOString();
  var rec = {
    earningId: generatePermanentId_("ERN"),
    driverId: driver.driverId,
    driverName: driver.fullName,
    bookingId: booking.bookingId,
    bookingNumber: booking.bookingNumber,
    grossFare: booking.fareBreakdown.grossTotal,
    agencyCommission: booking.fareBreakdown.agencyCommission,
    netEarning: booking.fareBreakdown.driverEarning,
    paymentStatus: "PENDING",
    payoutId: "",
    settlementDate: "",
    createdAt: now
  };
  return insertRow_(SHEET_NAMES.DRIVER_EARNINGS, rec);
}

function updatePaymentStatus_(actor, payload, requestId) {
  var verified = authorizeRole_(actor, ["ADMIN", "CUSTOMER"]);
  var booking = getBooking_(actor, { bookingId: payload.bookingId });
  if (!booking) throw createAppError_("Booking not found", 404, "NOT_FOUND");
  if (verified.role === "CUSTOMER") {
    if (["TRIP_COMPLETED", "PAYMENT_PENDING", "PAYMENT_COMPLETED"].indexOf(booking.status) === -1) {
      throw createAppError_("Payment can only be submitted after trip completion", 400, "TRIP_NOT_COMPLETED");
    }
    if (payload.status !== "PENDING" && payload.status !== "PAID") {
      throw createAppError_("Customers cannot set refund or failed statuses", 403, "FORBIDDEN");
    }
    if ((payload.method === "UPI" || payload.method === "ONLINE") && payload.status === "PAID" && !String(payload.transactionRef || "").trim()) {
      throw createAppError_("Transaction reference is required for UPI/Online payment", 400, "MISSING_TRANSACTION_REF");
    }
  }
  var effectiveStatus = verified.role === "CUSTOMER" && payload.method === "CASH" ? "PENDING" : payload.status;
  var settledAmount = verified.role === "ADMIN" ? Number(payload.amount) : Number(booking.fareBreakdown.grossTotal);
  var now = new Date().toISOString();

  var payments = readAllRows_(SHEET_NAMES.PAYMENTS);
  var existing = null;
  for (var i = 0; i < payments.length; i++) {
    if (payments[i].bookingId === booking.bookingId) {
      existing = payments[i];
      break;
    }
  }

  var payment;
  if (!existing) {
    payment = insertRow_(SHEET_NAMES.PAYMENTS, {
      paymentId: generatePermanentId_("PAY"),
      bookingId: booking.bookingId,
      bookingNumber: booking.bookingNumber,
      customerId: booking.customerId,
      customerName: booking.customerName,
      amount: settledAmount,
      method: payload.method,
      status: effectiveStatus,
      transactionRef: payload.transactionRef || "",
      paidAt: effectiveStatus === "PAID" ? now : "",
      createdAt: now,
      updatedAt: now
    });
  } else {
    payment = updateRowByKey_(SHEET_NAMES.PAYMENTS, "paymentId", existing.paymentId, {
      method: payload.method,
      status: effectiveStatus,
      amount: settledAmount,
      transactionRef: payload.transactionRef || existing.transactionRef,
      paidAt: effectiveStatus === "PAID" ? now : existing.paidAt,
      updatedAt: now
    });
  }

  var bPatch = { paymentMethod: payload.method, paymentStatus: effectiveStatus, updatedAt: now };
  if (effectiveStatus === "PAID" && (booking.status === "TRIP_COMPLETED" || booking.status === "PAYMENT_PENDING")) {
    var history = booking.statusHistory || [];
    history.push({ status: "PAYMENT_COMPLETED", changedAt: now, changedByUserId: verified.userId, changedByRole: verified.role, note: "Paid via " + payload.method });
    bPatch.status = "PAYMENT_COMPLETED";
    bPatch.statusHistoryJson = JSON.stringify(history);
  }
  var updatedBooking = updateRowByKey_(SHEET_NAMES.BOOKINGS, "bookingId", booking.bookingId, bPatch);
  if (verified.role === "ADMIN") {
    logAdminAction_(verified, "UPDATE_PAYMENT", "Payment", payment.paymentId, "", "status=" + effectiveStatus, requestId);
  }
  return { payment: payment, booking: hydrateBooking_(updatedBooking) };
}

function getPayments_(actor) {
  var verified = authorizeRole_(actor, ["ADMIN", "CUSTOMER"]);
  var rows = readAllRows_(SHEET_NAMES.PAYMENTS);
  if (verified.role === "CUSTOMER") {
    return rows.filter(function (p) { return p.customerId === verified.customerId; }).reverse();
  }
  return rows.reverse();
}

function getDriverEarnings_(actor, payload) {
  var verified = authorizeRole_(actor, ["ADMIN", "DRIVER"]);
  var rows = readAllRows_(SHEET_NAMES.DRIVER_EARNINGS);
  if (verified.role === "DRIVER") {
    return rows.filter(function (e) { return e.driverId === verified.driverId; }).reverse();
  }
  if (payload && payload.driverId) {
    return rows.filter(function (e) { return e.driverId === payload.driverId; }).reverse();
  }
  return rows.reverse();
}

function getPayouts_(actor, payload) {
  var verified = authorizeRole_(actor, ["ADMIN", "DRIVER"]);
  var rows = readAllRows_(SHEET_NAMES.DRIVER_PAYOUTS).map(function (p) {
    p.earningIds = safeParseJson_(p.earningIdsJson, []);
    return p;
  });
  if (verified.role === "DRIVER") {
    return rows.filter(function (p) { return p.driverId === verified.driverId; }).reverse();
  }
  if (payload && payload.driverId) {
    return rows.filter(function (p) { return p.driverId === payload.driverId; }).reverse();
  }
  return rows.reverse();
}

function approvePayout_(adminActor, payload, requestId) {
  var admin = authorizeRole_(adminActor, ["ADMIN"]);
  return withScriptLock_(function () {
    var earnings = readAllRows_(SHEET_NAMES.DRIVER_EARNINGS).filter(function (e) {
      return e.driverId === payload.driverId && e.paymentStatus === "PENDING";
    });
    if (earnings.length === 0) throw createAppError_("No pending earnings for driver", 400);

    var total = 0;
    var ids = [];
    for (var i = 0; i < earnings.length; i++) {
      total += Number(earnings[i].netEarning || 0);
      ids.push(earnings[i].earningId);
    }

    var now = new Date().toISOString();
    var payoutId = generatePermanentId_("POU");
    var payout = {
      payoutId: payoutId,
      driverId: payload.driverId,
      driverName: earnings[0].driverName,
      totalAmount: total,
      earningIdsJson: JSON.stringify(ids),
      status: "PAID",
      payoutMethod: payload.payoutMethod || "BANK_TRANSFER",
      referenceNumber: payload.referenceNumber || ("SETTLE-" + Date.now().toString().slice(-6)),
      approvedBy: admin.userId,
      approvedAt: now,
      createdAt: now
    };
    insertRow_(SHEET_NAMES.DRIVER_PAYOUTS, payout);

    for (var j = 0; j < earnings.length; j++) {
      updateRowByKey_(SHEET_NAMES.DRIVER_EARNINGS, "earningId", earnings[j].earningId, {
        paymentStatus: "SETTLED",
        payoutId: payoutId,
        settlementDate: now
      });
    }
    logAdminAction_(admin, "APPROVE_PAYOUT", "DriverPayout", payoutId, "", "amount=" + total, requestId);
    payout.earningIds = ids;
    return payout;
  });
}
