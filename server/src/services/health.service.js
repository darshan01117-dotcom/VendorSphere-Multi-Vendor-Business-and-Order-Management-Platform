import { env } from "../config/env.js";
import { getDatabaseStatus } from "../config/db.js";

export function getHealthStatus() {
  const dbStatus = getDatabaseStatus();

  return {
    status: "ok",
    environment: env.NODE_ENV,
    apiPrefix: env.API_PREFIX,
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
    database: dbStatus.state,
    databaseName: dbStatus.databaseName,
  };
}
