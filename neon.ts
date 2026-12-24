import { defineConfig } from "@neon/config/v1";

// Seeded by `neon config init --from-branch` from production.
// The AI Gateway is not readable from a branch (always available, credential-gated), so add
// `aiGateway: true` if the policy should declare it.
export default defineConfig({
  preview: {
    realtime: true,
  },
  auth: true,
  buckets: {
    uploads: { access: "private" },
  },
  functions: {
    api: {
      name: "ali motor api",
      source: "api/index.ts",
      env: {
        // Backup ke Google Sheets (Apps Script Web App URL).
        SHEET_URL: { value: process.env.VITE_SHEET_URL, required: true },
      },
    },
  },
});
