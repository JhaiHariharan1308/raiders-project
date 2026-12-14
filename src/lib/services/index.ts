import { getServerEnv } from "@/lib/config/env";
import { AgencyBackendProvider } from "./agency-service";
import { AppsScriptProvider } from "./apps-script-provider";
import { DemoProvider } from "./demo-provider";

const appsScriptProvider = new AppsScriptProvider();
const demoProvider = new DemoProvider();

export function getAgencyService(): AgencyBackendProvider {
  const { mode } = getServerEnv();
  return mode === "live" ? appsScriptProvider : demoProvider;
}
