import http from "node:http";
import app from "./app.js";
import { connectDatabase, disconnectDatabase } from "./config/db.js";
import { env } from "./config/env.js";
import { closeSocketServer, initializeSocketServer } from "./sockets/socket.js";

let server;

async function startServer() {
  try {
    await connectDatabase();

    server = http.createServer(app);
    initializeSocketServer(server, { clientUrl: env.CLIENT_URL });

    server.on("error", async (err) => {
      if (err?.code === "EADDRINUSE") {
        console.error(
          `[Startup Error] Port ${env.PORT} is already in use. Run 'netstat -ano | Select-String ":${env.PORT}"' in PowerShell to inspect the owning process.`
        );
      } else {
        console.error("[HTTP Server Error]", err?.message || err);
      }
      await closeSocketServer().catch(() => null);
      await disconnectDatabase().catch(() => null);
      process.exit(1);
    });

    server.listen(env.PORT, () => {
      console.log(
        `VendorSphere server running in ${env.NODE_ENV} mode on http://localhost:${env.PORT}`
      );
      console.log(`Health endpoint: http://localhost:${env.PORT}${env.API_PREFIX}/health`);
      console.log(`Socket.IO realtime notifications attached to port ${env.PORT}`);
    });
  } catch (error) {
    console.error("[Startup Error]", error.message);
    process.exit(1);
  }
}

async function shutdown(signal) {
  console.log(`\n[Shutdown] Received ${signal}. Closing Socket.IO, HTTP server and MongoDB connection...`);
  try {
    await closeSocketServer();
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await disconnectDatabase();
    process.exit(0);
  } catch (error) {
    console.error("[Shutdown Error]", error.message);
    process.exit(1);
  }
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

process.on("unhandledRejection", async (reason) => {
  console.error("Unhandled Rejection:", reason);
  await closeSocketServer();
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await disconnectDatabase();
  process.exit(1);
});

startServer();

export default server;
