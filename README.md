# n8n-nodes-shortconvos

Official **n8n** community node for **[ShortConvos](https://shortconvos.com/)** — connect workflows directly to ShortConvos's public read-only API (`/api/v1/*`) with **zero runtime dependencies** and **zero API key setup**.

## Operations

| Operation | Endpoint | Description |
| --- | --- | --- |
| **Get Daily Scenario** | `GET /api/v1/daily-scenario` | Fetches today's deterministic 60-second ShortConvos scene (or any `YYYY-MM-DD` UTC date). |
| **List Scenarios** | `GET /api/v1/scenarios` | Lists public scenarios across all 5 packs (`everyday-nerve`, `money-career`, `doors-desks`, `everyday-social`, `sales-gatekeepers`). |
| **Get Pitch Reference** | `GET /api/v1/pitch-reference` | Returns published adult conversational pitch reference bands (Baken & Orlikoff 2000 / Simpson 2009) and optionally maps a `Hz` value (`50–500`) to nearest equal-temperament musical note and register descriptor. |

## Local Build & Test

```bash
npm install
npm run build
npm test

# Optional live smoke test against https://shortconvos.com
SHORTCONVOS_LIVE_TEST=1 npm test
```

## Publishing to npm & Submitting to n8n Verified Community Nodes

1. Configure `NPM_TOKEN` in GitHub repository secrets (or publish with `npm publish --provenance --access public` from GitHub Actions).
2. Trigger `.github/workflows/publish.yml` via workflow dispatch or tag `n8n-nodes-shortconvos-v1.0.0`.
3. Verify the package appears on `https://www.npmjs.com/package/n8n-nodes-shortconvos` with:
   - `"dependencies": {}` (zero runtime dependencies — required for n8n Cloud Verified Community Nodes)
   - `"license": "MIT"`
   - `"homepage": "https://shortconvos.com/developers"`
   - npm provenance badge attached
4. Submit `n8n-nodes-shortconvos` at **[creators.n8n.io/nodes](https://creators.n8n.io/nodes)** for n8n Verified Community Node review:
   - Package Name: `n8n-nodes-shortconvos`
   - Documentation URL: `https://shortconvos.com/developers`
   - Support Email: `hello@shortconvos.com`
   - Category: Productivity / Communication

## Links

- [ShortConvos](https://shortconvos.com/)
- [ShortConvos Developers & API](https://shortconvos.com/developers)
- [Voice Pitch Analyzer](https://shortconvos.com/voice-pitch-analyzer)
- [Acoustic Methodology](https://shortconvos.com/methodology)
