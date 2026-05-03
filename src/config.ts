import dotenv from "dotenv";

dotenv.config();

export const appConfig = {
  host: process.env.HOST ?? "127.0.0.1",
  mcpEndpoint: (process.env.MCP_ENDPOINT ?? "/mcp") as `/${string}`,
  port: Number(process.env.PORT ?? "8080"),
  serverName: "anime-mcp",
  serverVersion: "1.0.0" as const,
  webUiPassword: process.env.WEBUI_PASSWORD ?? "change-me",
  webUiSessionSecret:
    process.env.WEBUI_SESSION_SECRET ?? "replace-this-session-secret",
  webUiTitle: process.env.WEBUI_TITLE ?? "Anime MCP Control Center",
};

export function getPublicEnvSummary() {
  return [
    { key: "HOST", value: appConfig.host },
    { key: "PORT", value: String(appConfig.port) },
    { key: "MCP_ENDPOINT", value: appConfig.mcpEndpoint },
    { key: "WEBUI_TITLE", value: appConfig.webUiTitle },
  ];
}
