export type ShortConvosOperation =
  | "dailyScenario"
  | "listScenarios"
  | "pitchReference";

export const DEFAULT_BASE_URL = "https://shortconvos.com";

export const VALID_PACKS = [
  "everyday-nerve",
  "money-career",
  "doors-desks",
  "everyday-social",
  "sales-gatekeepers",
] as const;

export interface ShortConvosRequestSpec {
  method: "GET";
  url: string;
  qs: Record<string, string>;
}

export function normalizeBaseUrl(raw?: string): string {
  const trimmed = (raw ?? "").trim().replace(/\/+$/, "");
  if (!trimmed) return DEFAULT_BASE_URL;
  return trimmed;
}

export function buildShortConvosRequest(
  operation: ShortConvosOperation,
  params: {
    baseUrl?: string;
    date?: string;
    pack?: string;
    hz?: number | string;
  } = {}
): ShortConvosRequestSpec {
  const base = normalizeBaseUrl(params.baseUrl);
  const qs: Record<string, string> = {};

  if (operation === "dailyScenario") {
    const date = (params.date ?? "").trim();
    if (date) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        throw new Error(
          `Invalid date "${date}". Expected YYYY-MM-DD (for example 2026-12-08).`
        );
      }
      qs.date = date;
    }
    return {
      method: "GET",
      url: `${base}/api/v1/daily-scenario`,
      qs,
    };
  }

  if (operation === "listScenarios") {
    const pack = (params.pack ?? "").trim();
    if (pack && pack !== "all") {
      if (!(VALID_PACKS as readonly string[]).includes(pack)) {
        throw new Error(
          `Unknown pack "${pack}". Allowed values: ${VALID_PACKS.join(", ")}.`
        );
      }
      qs.pack = pack;
    }
    return {
      method: "GET",
      url: `${base}/api/v1/scenarios`,
      qs,
    };
  }

  if (operation === "pitchReference") {
    const rawHz = params.hz;
    if (rawHz !== undefined && rawHz !== null && String(rawHz).trim() !== "") {
      const numeric = Number(rawHz);
      if (!Number.isFinite(numeric) || numeric < 50 || numeric > 500) {
        throw new Error(
          `Invalid hz "${String(rawHz)}". Expected a number between 50 and 500.`
        );
      }
      qs.hz = String(numeric);
    }
    return {
      method: "GET",
      url: `${base}/api/v1/pitch-reference`,
      qs,
    };
  }

  throw new Error(`Unsupported ShortConvos operation: ${String(operation)}`);
}
