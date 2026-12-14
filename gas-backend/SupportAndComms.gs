/**
 * Notifications (In-App + Optional Email via MailApp) & Support Tickets
 */

function createNotification_(recipientUserId, recipientRole, type, title, message, bookingId) {
  var now = new Date().toISOString();
  var rec = {
    notificationId: generatePermanentId_("NTF"),
    recipientUserId: recipientUserId,
    recipientRole: recipientRole,
    type: type,
    title: title,
    message: message,
    bookingId: bookingId || "",
    channel: "IN_APP",
    read: false,
    createdAt: now
  };
  insertRow_(SHEET_NAMES.NOTIFICATIONS, rec);

  var cfg = getScriptConfig_();
  if (cfg.emailNotificationsEnabled) {
    try {
      var users = readAllRows_(SHEET_NAMES.USERS);
      for (var i = 0; i < users.length; i++) {
        if (users[i].userId === recipientUserId && users[i].email) {
          MailApp.sendEmail(users[i].email, "[DRIVARZ] " + title, message);
          break;
        }
      }
    } catch (e) {
      // Do not fail booking workflow if MailApp quota is exhausted
    }
  }
  return rec;
}

function getNotifications_(actor) {
  var verified = verifySession_(actor);
  var rows = readAllRows_(SHEET_NAMES.NOTIFICATIONS);
  return rows
    .filter(function (n) { return n.recipientUserId === verified.userId; })
    .map(function (n) {
      n.read = n.read === true || n.read === "true" || n.read === "TRUE";
      return n;
    })
    .reverse();
}

function markNotificationRead_(actor, payload) {
  var verified = verifySession_(actor);
  var updated = updateRowByKey_(SHEET_NAMES.NOTIFICATIONS, "notificationId", payload.notificationId, { read: true });
  if (!updated || updated.recipientUserId !== verified.userId) {
    throw createAppError_("Notification not found", 404, "NOT_FOUND");
  }
  updated.read = true;
  return updated;
}

function hydrateTicket_(row) {
  return {
    ticketId: row.ticketId,
    ticketNumber: row.ticketNumber,
    createdByUserId: row.createdByUserId,
    createdByRole: row.createdByRole,
    createdByName: row.createdByName,
    bookingId: row.bookingId || undefined,
    category: row.category,
    subject: row.subject,
    description: row.description,
    status: row.status,
    priority: row.priority,
    messages: safeParseJson_(row.messagesJson, []),
    resolutionNotes: row.resolutionNotes || "",
    assignedAdminId: row.assignedAdminId || "",
    createdAt: row.createdAt,
    updatedAt: row.updatedAt
  };
}

function createSupportTicket_(actor, payload) {
  var verified = verifySession_(actor);
  var now = new Date().toISOString();
  var existing = readAllRows_(SHEET_NAMES.SUPPORT_TICKETS);
  var ticketNumber = "TCK-" + new Date().getFullYear() + "-" + ("00000" + (existing.length + 1)).slice(-5);
  var msg = {
    messageId: generatePermanentId_("MSG"),
    senderUserId: verified.userId,
    senderRole: verified.role,
    senderName: verified.fullName,
    body: payload.description,
    createdAt: now
  };
  var rec = {
    ticketId: generatePermanentId_("TCK"),
    ticketNumber: ticketNumber,
    createdByUserId: verified.userId,
    createdByRole: verified.role,
    createdByName: verified.fullName,
    bookingId: payload.bookingId || "",
    category: payload.category,
    subject: payload.subject,
    description: payload.description,
    status: "OPEN",
    priority: payload.priority || "MEDIUM",
    messagesJson: JSON.stringify([msg]),
    resolutionNotes: "",
    assignedAdminId: "",
    createdAt: now,
    updatedAt: now
  };
  insertRow_(SHEET_NAMES.SUPPORT_TICKETS, rec);
  return hydrateTicket_(rec);
}

function getSupportTickets_(actor) {
  var verified = verifySession_(actor);
  var rows = readAllRows_(SHEET_NAMES.SUPPORT_TICKETS).map(hydrateTicket_);
  if (verified.role === "ADMIN") return rows.reverse();
  return rows.filter(function (t) { return t.createdByUserId === verified.userId; }).reverse();
}

function updateSupportTicket_(actor, payload, requestId) {
  var verified = verifySession_(actor);
  var rows = readAllRows_(SHEET_NAMES.SUPPORT_TICKETS).map(hydrateTicket_);
  var ticket = null;
  for (var i = 0; i < rows.length; i++) {
    if (rows[i].ticketId === payload.ticketId) {
      ticket = rows[i];
      break;
    }
  }
  if (!ticket) throw createAppError_("Ticket not found", 404, "NOT_FOUND");
  if (verified.role !== "ADMIN" && ticket.createdByUserId !== verified.userId) {
    throw createAppError_("Forbidden", 403, "FORBIDDEN");
  }

  var now = new Date().toISOString();
  var messages = ticket.messages || [];
  if (payload.message) {
    messages.push({
      messageId: generatePermanentId_("MSG"),
      senderUserId: verified.userId,
      senderRole: verified.role,
      senderName: verified.fullName,
      body: payload.message,
      createdAt: now
    });
  }
  var patch = { messagesJson: JSON.stringify(messages), updatedAt: now };
  if (payload.status) {
    if (verified.role !== "ADMIN" && payload.status !== "CLOSED") {
      throw createAppError_("Only admins can update ticket status", 403, "FORBIDDEN");
    }
    patch.status = payload.status;
  }
  if (payload.resolutionNotes && verified.role === "ADMIN") {
    patch.resolutionNotes = payload.resolutionNotes;
  }
  var updated = updateRowByKey_(SHEET_NAMES.SUPPORT_TICKETS, "ticketId", ticket.ticketId, patch);
  if (verified.role === "ADMIN") {
    logAdminAction_(verified, "UPDATE_SUPPORT_TICKET", "SupportTicket", ticket.ticketId, "", "status=" + (patch.status || ticket.status), requestId);
  }
  return hydrateTicket_(updated);
}
