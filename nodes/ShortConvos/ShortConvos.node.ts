import {
  buildShortConvosRequest,
  DEFAULT_BASE_URL,
  type ShortConvosOperation,
} from "./client";

import type {
  IDataObject,
  IExecuteFunctions,
  INodeExecutionData,
  INodeType,
  INodeTypeDescription,
  JsonObject,
} from "n8n-workflow";
import {
  NodeApiError,
  NodeConnectionTypes,
  NodeOperationError,
} from "n8n-workflow";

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
    inputs: [NodeConnectionTypes.Main],
    outputs: [NodeConnectionTypes.Main],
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
            action: "Get published vocal pitch reference and nearest note",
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
          { name: "Doors & Desks", value: "doors-desks" },
          { name: "Everyday Nerve", value: "everyday-nerve" },
          { name: "Everyday Social & Calls", value: "everyday-social" },
          { name: "Money & Work", value: "money-career" },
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
          "Optional speaking fundamental frequency in Hz (50–500) to map to nearest musical note and vocal register band",
        displayOptions: {
          show: {
            operation: ["pitchReference"],
          },
        },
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
          baseUrl: DEFAULT_BASE_URL,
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
          json: payload as IDataObject,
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
        if (error instanceof NodeOperationError) {
          throw new NodeOperationError(this.getNode(), error.message, {
            itemIndex: i,
          });
        }
        throw new NodeApiError(this.getNode(), error as JsonObject, {
          itemIndex: i,
        });
      }
    }

    return [returnData];
  }
}
