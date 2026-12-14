export interface BrandConfig {
  name: string;
  tagline: string;
  shortDescription: string;
  supportEmail: string;
  supportPhone: string;
  whatsappNumber: string;
  currencySymbol: string;
  currencyCode: string;
  appUrl: string;
  headquarters: string;
  yearsExperience: string;
  serviceLocationsLabel: string;
  happyCustomersLabel: string;
}

const supportPhone = process.env.NEXT_PUBLIC_SUPPORT_PHONE || "+91 98765 43210";
const rawWhatsapp =
  process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || supportPhone;

export function toTelHref(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}

export function toWhatsappHref(phone: string, message?: string): string {
  const digits = phone.replace(/\D/g, "");
  const query = message ? `?text=${encodeURIComponent(message)}` : "";
  return `https://wa.me/${digits}${query}`;
}

export const brandConfig: BrandConfig = {
  name: process.env.NEXT_PUBLIC_BRAND_NAME || "DRIVARZ",
  tagline:
    process.env.NEXT_PUBLIC_BRAND_TAGLINE ||
    "Your Car. Our Professional Driver.",
  shortDescription:
    "Verified, background-checked professional acting drivers dispatched on demand across Tamil Nadu — check live coverage for all 38 districts on drivarz.com and drivarz.in.",
  supportEmail:
    process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "support@drivarz.com",
  supportPhone,
  whatsappNumber: rawWhatsapp,
  currencySymbol: process.env.NEXT_PUBLIC_CURRENCY_SYMBOL || "₹",
  currencyCode: "INR",
  appUrl: process.env.NEXT_PUBLIC_APP_URL || "https://drivarz.com",
  headquarters:
    process.env.NEXT_PUBLIC_HEADQUARTERS ||
    "Namakkal & Paramathi Velur, Tamil Nadu",
  yearsExperience: process.env.NEXT_PUBLIC_YEARS_EXPERIENCE || "10+",
  serviceLocationsLabel:
    process.env.NEXT_PUBLIC_SERVICE_LOCATIONS || "Tamil Nadu (38 districts)",
  happyCustomersLabel:
    process.env.NEXT_PUBLIC_HAPPY_CUSTOMERS || "5,000+",
};
