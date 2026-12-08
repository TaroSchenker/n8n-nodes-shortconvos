import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { ShortConvos } = require("../dist/nodes/ShortConvos/ShortConvos.node.js");
const { buildShortConvosRequest } = require("../dist/nodes/ShortConvos/client.js");

function createContext(params, httpImpl) {
  return {
    getInputData() {
      return [{ json: {} }];
    },
    getNodeParameter(name, _idx, fallback) {
      return Object.prototype.hasOwnProperty.call(params, name)
        ? params[name]
        : fallback;
    },
    continueOnFail() {
      return false;
    },
    helpers: {
      httpRequest: httpImpl,
    },
  };
}

test("package metadata enforces zero runtime dependencies and ShortConvos homepage", () => {
  const pkg = JSON.parse(
    readFileSync(path.resolve("package.json"), "utf8")
  );
  assert.equal(pkg.name, "n8n-nodes-shortconvos");
  assert.equal(pkg.license, "MIT");
  assert.equal(pkg.homepage, "https://shortconvos.com/developers");
  assert.deepEqual(pkg.dependencies, {});
  assert.ok(existsSync(path.resolve("dist/nodes/ShortConvos/shortconvos.svg")));
});

test("buildShortConvosRequest builds valid URLs and rejects invalid inputs", () => {
  const daily = buildShortConvosRequest("dailyScenario", { date: "2026-12-08" });
  assert.equal(daily.url, "https://shortconvos.com/api/v1/daily-scenario");
  assert.deepEqual(daily.qs, { date: "2026-12-08" });

  const scenarios = buildShortConvosRequest("listScenarios", {
    pack: "everyday-nerve",
  });
  assert.equal(scenarios.url, "https://shortconvos.com/api/v1/scenarios");
  assert.deepEqual(scenarios.qs, { pack: "everyday-nerve" });

  const pitch = buildShortConvosRequest("pitchReference", { hz: "140" });
  assert.equal(pitch.url, "https://shortconvos.com/api/v1/pitch-reference");
  assert.deepEqual(pitch.qs, { hz: "140" });

  assert.throws(() =>
    buildShortConvosRequest("dailyScenario", { date: "12/08/2026" })
  );
  assert.throws(() =>
    buildShortConvosRequest("listScenarios", { pack: "unknown-pack" })
  );
  assert.throws(() =>
    buildShortConvosRequest("pitchReference", { hz: "999" })
  );
});

test("ShortConvos node executes dailyScenario, listScenarios, and pitchReference cleanly", async () => {
  const node = new ShortConvos();
  const seenRequests = [];

  const mockHttp = async (opts) => {
    seenRequests.push(opts);
    if (opts.url.endsWith("/api/v1/daily-scenario")) {
      return {
        slug: "wrong-order",
        title: "The $19 Mix-Up",
        pack: "everyday-nerve",
        durationSeconds: 60,
        date: opts.qs?.date ?? "2026-12-08",
      };
    }
    if (opts.url.endsWith("/api/v1/scenarios")) {
      return {
        pack: opts.qs?.pack ?? null,
        total: 4,
        scenarios: [{ slug: "barista-discount", title: "10% Off at Rush Hour" }],
      };
    }
    if (opts.url.endsWith("/api/v1/pitch-reference")) {
      return {
        unit: "Hz",
        reading: { hz: 140, nearestNote: "C#3" },
      };
    }
    throw new Error("Unexpected URL: " + opts.url);
  };

  const [dailyOut] = await node.execute.call(
    createContext({ operation: "dailyScenario", date: "2026-12-08" }, mockHttp)
  );
  assert.equal(dailyOut[0].json.slug, "wrong-order");
  assert.equal(dailyOut[0].json.durationSeconds, 60);

  const [catalogOut] = await node.execute.call(
    createContext({ operation: "listScenarios", pack: "everyday-nerve" }, mockHttp)
  );
  assert.equal(catalogOut[0].json.pack, "everyday-nerve");
  assert.equal(catalogOut[0].json.total, 4);

  const [pitchOut] = await node.execute.call(
    createContext({ operation: "pitchReference", hz: "140" }, mockHttp)
  );
  assert.equal(pitchOut[0].json.reading.nearestNote, "C#3");

  assert.equal(seenRequests.length, 3);
});

test("optional live smoke test against shortconvos.com when SHORTCONVOS_LIVE_TEST=1", async (t) => {
  if (process.env.SHORTCONVOS_LIVE_TEST !== "1") {
    t.skip("Set SHORTCONVOS_LIVE_TEST=1 to run live HTTP assertions");
    return;
  }

  const node = new ShortConvos();
  const liveHttp = async (opts) => {
    const url = new URL(opts.url);
    if (opts.qs) {
      for (const [k, v] of Object.entries(opts.qs)) {
        url.searchParams.set(k, v);
      }
    }
    const res = await fetch(url.toString(), { headers: opts.headers });
    assert.equal(res.status, 200, `Expected 200 from ${url.toString()}`);
    return res.json();
  };

  const [daily] = await node.execute.call(
    createContext({ operation: "dailyScenario" }, liveHttp)
  );
  assert.ok(daily[0].json.slug);

  const [scenarios] = await node.execute.call(
    createContext({ operation: "listScenarios", pack: "everyday-nerve" }, liveHttp)
  );
  assert.ok(Array.isArray(scenarios[0].json.scenarios));

  const [pitch] = await node.execute.call(
    createContext({ operation: "pitchReference", hz: "140" }, liveHttp)
  );
  assert.equal(pitch[0].json.reading.nearestNote, "C#3");
});
