export type ServiceLaunchStatus = "live" | "coming-soon";
export type ServiceLaunchConfig = Record<string, ServiceLaunchStatus>;

export const DEFAULT_SERVICE_LAUNCH: ServiceLaunchConfig = {
  // The public site starts in a safe Coming Soon state. An administrator can
  // enable the whole site, then enable individual business lines when ready.
  site: "coming-soon",
  marketplace: "coming-soon",
  "catering-events": "coming-soon",
  construction: "coming-soon",
  "car-rental": "coming-soon",
  vehicles: "coming-soon",
  "travel-trips": "coming-soon",
  "salon-beauty": "coming-soon",
  logistics: "coming-soon",
  "tech-repairs": "coming-soon",
  "graphic-design": "coming-soon",
};

export function normalizeServiceLaunch(value: unknown): ServiceLaunchConfig {
  const input = value && typeof value === "object"
    ? value as Record<string, unknown>
    : {};
  const result = { ...DEFAULT_SERVICE_LAUNCH };
  for (const key of Object.keys(result)) {
    if (input[key] === "live" || input[key] === "coming-soon") {
      result[key] = input[key];
    }
  }
  return result;
}
