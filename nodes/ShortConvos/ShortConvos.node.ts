import {
  buildShortConvosRequest,
  DEFAULT_BASE_URL,
  type ShortConvosOperation,
} from "./client";

/**
 * Minimal structural n8n-workflow interfaces so this package ships with
 * ZERO runtime dependencies while remaining 100% compatible with n8n Nodes API v1.
 */
export interface INodePropertyOptions {
  name: string;
  value: string;
  description?: string;
  action?: string;
}

export interface INodeProperties {
  displayName: string;
  name: string;
  type: "options" | "string" | "number";
  noDataExpression?: boolean;
  default: string | number;
  description?: string;
  placeholder?: string;
  displayOptions?: {
    show?: Record<string, Array<string | number | boolean>>;
  };
  typeOptions?: {
    minValue?: number;
    maxValue?: number;
    numberPrecision?: number;
  };
  options?: INodePropertyOptions[];
}

export interface INodeTypeDescription {
  displayName: string;
  name: string;
  icon: string;
  group: string[];
  version: number;
  subtitle: string;
  description: string;
  defaults: { name: string };
  inputs: string[];
  outputs: string[];
  usableAsTool?: boolean;
  properties: INodeProperties[];
}

export interface INodeExecutionData {
  json: Record<string, unknown>;
  pairedItem?: { item: number };
}

export interface IHttpRequestOptions {
  method: "GET";
  url: string;
  qs?: Record<string, string>;
  json?: boolean;
  headers?: Record<string, string>;
}

export interface IExecuteFunctions {
  getInputData(): INodeExecutionData[];
  getNodeParameter(name: string, itemIndex: number, fallback?: unknown): unknown;
  continueOnFail(): boolean;
  helpers: {
    httpRequest(options: IHttpRequestOptions): Promise<unknown>;
  };
}

export interface INodeType {
  description: INodeTypeDescription;
  execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]>;
}

export class ShortConvos implements INodeType {
  description: INodeTypeDescription = {
    displayName: "ShortConvos",
    name: "shortConvos",
    icon: "file:shortconvos.svg",
    group: ["transform"],
    version: 1,
    subtitle: '={{$parameter["operation"]}}',
    description:
      "Fetch ShortConvos daily 60s conversation scenarios, scenario catalogs, and published speech pitch reference bands (Hz to musical note)",
    defaults: {
      name: "ShortConvos",
    },
    inputs: ["main"],
    outputs: ["main"],
    usableAsTool: true,
    properties: [
      {
        displayName: "Operation",
        name: "operation",
        type: "options",
        noDataExpression: true,
        default: "dailyScenario",
        options: [
          {
            name: "Get Daily Scenario",
            value: "dailyScenario",
            action: "Get daily 60s conversation scenario",
            description:
              "Fetch the deterministic featured ShortConvos scenario for today or a specific YYYY-MM-DD date",
          },
          {
            name: "List Scenarios",
            value: "listScenarios",
            action: "List public conversation scenarios",
            description:
              "List the public ShortConvos scenario catalog with an optional pack filter",
          },
          {
            name: "Get Pitch Reference",
            value: "pitchReference",
            action: "Get published vocal pitch reference and Hz-to-note lookup",
            description:
              "Fetch published adult conversational pitch reference bands (Baken & Orlikoff / Simpson) and optionally map Hz to a musical note",
          },
        ],
      },
      {
        displayName: "Date (UTC)",
        name: "date",
        type: "string",
        default: "",
        placeholder: "2026-12-08",
        description:
          "Optional calendar date in YYYY-MM-DD format. Leave empty for today's UTC scenario.",
        displayOptions: {
          show: {
            operation: ["dailyScenario"],
          },
        },
      },
      {
        displayName: "Pack Filter",
        name: "pack",
        type: "options",
        default: "all",
        description: "Optional situation pack filter",
        displayOptions: {
          show: {
            operation: ["listScenarios"],
          },
        },
        options: [
          { name: "All Packs", value: "all" },
          { name: "Everyday Nerve", value: "everyday-nerve" },
          { name: "Money & Work", value: "money-career" },
          { name: "Doors & Desks", value: "doors-desks" },
          { name: "Everyday Social & Calls", value: "everyday-social" },
          { name: "Sales & Pitching", value: "sales-gatekeepers" },
        ],
      },
      {
        displayName: "Pitch Frequency (Hz)",
        name: "hz",
        type: "string",
        default: "",
        placeholder: "140",
        description:
          "Optional speaking fundamental frequency in Hz (50–500) to map to nearest musical note and vocal register band.",
        displayOptions: {
          show: {
            operation: ["pitchReference"],
          },
        },
      },
      {
        displayName: "Base URL",
        name: "baseUrl",
        type: "string",
        default: DEFAULT_BASE_URL,
        description:
          "ShortConvos API origin (defaults to https://shortconvos.com).",
      },
    ],
  };

  async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
    const items = this.getInputData();
    const returnData: INodeExecutionData[] = [];

    for (let i = 0; i < items.length; i++) {
      try {
        const operation = String(
          this.getNodeParameter("operation", i, "dailyScenario")
        ) as ShortConvosOperation;
        const baseUrl = String(
          this.getNodeParameter("baseUrl", i, DEFAULT_BASE_URL)
        );

        const date =
          operation === "dailyScenario"
            ? String(this.getNodeParameter("date", i, ""))
            : undefined;
        const pack =
          operation === "listScenarios"
            ? String(this.getNodeParameter("pack", i, "all"))
            : undefined;
        const hz =
          operation === "pitchReference"
            ? String(this.getNodeParameter("hz", i, ""))
            : undefined;

        const spec = buildShortConvosRequest(operation, {
          baseUrl,
          date,
          pack,
          hz,
        });

        const response = await this.helpers.httpRequest({
          method: spec.method,
          url: spec.url,
          qs: Object.keys(spec.qs).length > 0 ? spec.qs : undefined,
          json: true,
          headers: {
            Accept: "application/json",
          },
        });

        const payload =
          response && typeof response === "object" && !Array.isArray(response)
            ? (response as Record<string, unknown>)
            : { data: response };

        returnData.push({
          json: payload,
          pairedItem: { item: i },
        });
      } catch (error) {
        if (this.continueOnFail()) {
          returnData.push({
            json: {
              error: error instanceof Error ? error.message : String(error),
            },
            pairedItem: { item: i },
          });
          continue;
        }
        throw error;
      }
    }

    return [returnData];
  }
}
