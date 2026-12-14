import crypto from "crypto";

export function generatePermanentId(prefix: string): string {
  const rand = crypto.randomBytes(4).toString("hex").toUpperCase();
  const ts = Date.now().toString(36).toUpperCase().slice(-5);
  return `${prefix}-${ts}${rand}`;
}

export function generateBookingNumber(sequenceNumber: number): string {
  const year = new Date().getFullYear();
  const padded = String(sequenceNumber).padStart(6, "0");
  return `BK-${year}-${padded}`;
}

export function generateTicketNumber(sequenceNumber: number): string {
  const year = new Date().getFullYear();
  const padded = String(sequenceNumber).padStart(5, "0");
  return `TCK-${year}-${padded}`;
}

export function generatePickupOtp(): string {
  return String(crypto.randomInt(1000, 9999));
}

export function generateRequestId(): string {
  return `req_${crypto.randomBytes(6).toString("hex")}`;
}
