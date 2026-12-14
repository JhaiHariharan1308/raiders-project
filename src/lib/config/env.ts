export type BackendMode = "demo" | "live";

export interface ServerBackendStatus {
  mode: BackendMode;
  appsScriptConfigured: boolean;
  authSecretConfigured: boolean;
  smsConfigured: boolean;
  whatsappConfigured: boolean;
  emailConfigured: boolean;
  databaseName: string;
}

export function getServerEnv() {
  const requestedMode = (process.env.BACKEND_MODE || "demo").toLowerCase();
  const appsScriptUrl = (process.env.APPS_SCRIPT_WEB_APP_URL || "").trim();
  const appsScriptSecret = (process.env.APPS_SCRIPT_API_SECRET || "").trim();
  const authSecret = (process.env.AUTH_SESSION_SECRET || "").trim();

  const appsScriptConfigured =
    appsScriptUrl.startsWith("https://script.google.com/") &&
    appsScriptSecret.length >= 16;

  // Never pretend live backend is active if Apps Script URL/secret are missing.
  const mode: BackendMode =
    requestedMode === "live" && appsScriptConfigured ? "live" : "demo";

  return {
    requestedMode,
    mode,
    appsScriptConfigured,
    appsScriptUrl,
    appsScriptSecret,
    appsScriptTimeoutMs: Number(process.env.APPS_SCRIPT_TIMEOUT_MS || "15000"),
    authSecret:
      authSecret.length >= 32
        ? authSecret
        : "drivarz-dev-ephemeral-secret-configure-AUTH_SESSION_SECRET-in-env",
    authSecretConfigured: authSecret.length >= 32,
    authSessionTtlHours: Number(process.env.AUTH_SESSION_TTL_HOURS || "24"),
    authCookieName: process.env.AUTH_COOKIE_NAME || "drivarz_session",
    smsConfigured: process.env.SMS_PROVIDER_ENABLED === "true",
    whatsappConfigured: process.env.WHATSAPP_PROVIDER_ENABLED === "true",
    emailConfigured: appsScriptConfigured,
  };
}

export function getBackendStatusSummary(): ServerBackendStatus {
  const env = getServerEnv();
  return {
    mode: env.mode,
    appsScriptConfigured: env.appsScriptConfigured,
    authSecretConfigured: env.authSecretConfigured,
    smsConfigured: env.smsConfigured,
    whatsappConfigured: env.whatsappConfigured,
    emailConfigured: env.emailConfigured,
    databaseName: "DRIVARZ_AGENCY_DATABASE",
  };
}
