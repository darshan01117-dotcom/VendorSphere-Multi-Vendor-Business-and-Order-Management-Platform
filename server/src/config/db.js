import mongoose from "mongoose";
import { env, getActiveMongoUri } from "./env.js";

const READY_STATE_LABELS = {
  0: "disconnected",
  1: "connected",
  2: "connecting",
  3: "disconnecting",
};

let listenersBound = false;

/**
 * Masks optional MongoDB Atlas/user credentials before logging URIs.
 */
export function redactMongoUri(uri = "") {
  return String(uri).replace(/\/\/([^:@/]+):([^@/]+)@/, "//***:***@");
}

function bindConnectionEvents(quiet = false) {
  if (listenersBound) return;
  listenersBound = true;

  mongoose.connection.on("connected", () => {
    if (!quiet && env.NODE_ENV !== "test") {
      console.log(
        `[MongoDB] Connected to database "${mongoose.connection.name}" at ${mongoose.connection.host}:${mongoose.connection.port}`
      );
    }
  });

  mongoose.connection.on("error", (err) => {
    if (env.NODE_ENV !== "test") {
      console.error("[MongoDB] Connection error:", err.message);
    }
  });

  mongoose.connection.on("disconnected", () => {
    if (!quiet && env.NODE_ENV !== "test") {
      console.warn("[MongoDB] Connection disconnected.");
    }
  });
}

/**
 * Connects Mongoose to MongoDB (local standalone or MongoDB Atlas).
 * Enforces strictQuery and reasonable serverSelectionTimeoutMS for fast failure feedback.
 */
export async function connectDatabase({ uri = getActiveMongoUri(), quiet = false } = {}) {
  bindConnectionEvents(quiet);

  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  mongoose.set("strictQuery", true);

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
    });
    return mongoose.connection;
  } catch (error) {
    const safeTarget = redactMongoUri(uri);
    throw new Error(
      `Failed to connect to MongoDB (${safeTarget}): ${error.message}. Verify the Windows MongoDB service or Atlas URI.`
    );
  }
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

export function getDatabaseStatus() {
  const readyState = mongoose.connection.readyState;
  const state = READY_STATE_LABELS[readyState] || "unknown";
  return {
    state,
    readyState,
    databaseName: readyState === 1 ? mongoose.connection.name : null,
    host: readyState === 1 ? mongoose.connection.host : null,
  };
}

/**
 * Detects whether the active MongoDB deployment runs as a replica set (required for ACID transactions).
 * Standalone local Windows MongoDB supports atomic single-document/conditional updates instead.
 */
export async function checkTransactionSupport() {
  if (mongoose.connection.readyState !== 1) {
    return { supportsTransactions: false, mode: "disconnected" };
  }

  try {
    const admin = mongoose.connection.db.admin();
    const hello = await admin.command({ hello: 1 });
    const isReplicaSet = Boolean(hello?.setName);
    return {
      supportsTransactions: isReplicaSet,
      mode: isReplicaSet ? `replicaSet:${hello.setName}` : "standalone",
    };
  } catch {
    return { supportsTransactions: false, mode: "unknown" };
  }
}
