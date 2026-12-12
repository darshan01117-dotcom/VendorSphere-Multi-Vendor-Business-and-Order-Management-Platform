import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "../../server/node_modules/express/index.js";
import { Server } from "../../server/node_modules/socket.io/dist/index.js";

/**
 * Day 10 Learning Lab – Isolated Two-User Socket.IO Real-Time Chat Server
 * Does not touch VendorSphere's production port (5000) or MongoDB database.
 */
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.DAY10_CHAT_PORT || 5100);

const app = express();
const httpServer = http.createServer(app);
const io = new Server(httpServer, {
  cors: { origin: "*" },
});

app.get("/", (_req, res) => {
  res.sendFile(path.join(__dirname, "chat-client.html"));
});

io.on("connection", (socket) => {
  console.log(`[Day10 Chat] Client connected: ${socket.id}`);

  socket.join("learning-room");
  io.to("learning-room").emit("chat:system", {
    message: `User (${socket.id.slice(0, 6)}) joined the chat room.`,
    timestamp: new Date().toISOString(),
  });

  socket.on("chat:send", (payload = {}, callback) => {
    const sender = String(payload.sender || "Student").trim();
    const message = String(payload.message || "").trim();

    if (!message) {
      if (typeof callback === "function") {
        callback({ ok: false, error: "Message cannot be empty." });
      }
      return;
    }

    const msgPayload = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      sender,
      message,
      timestamp: new Date().toISOString(),
    };

    io.to("learning-room").emit("chat:receive", msgPayload);
    if (typeof callback === "function") {
      callback({ ok: true, msgPayload });
    }
  });

  socket.on("disconnect", (reason) => {
    console.log(`[Day10 Chat] Client disconnected: ${socket.id} (${reason})`);
    io.to("learning-room").emit("chat:system", {
      message: `User (${socket.id.slice(0, 6)}) left the chat.`,
      timestamp: new Date().toISOString(),
    });
  });
});

httpServer.listen(PORT, () => {
  console.log(`Day 10 Socket.IO Chat Lab running at http://localhost:${PORT}`);
});
