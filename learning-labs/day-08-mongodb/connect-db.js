// Topic 35: Mongoose – Introduction & Connecting MongoDB Cleanly
import { createRequire } from "node:module";

const require = createRequire(new URL("../../server/package.json", import.meta.url));
const mongoose = require("mongoose");

export const LAB_MONGO_URI = "mongodb://127.0.0.1:27017/vendorsphere_lab_day08";

/**
 * Connects specifically to the isolated Day 8 learning lab database so
 * Student exercises never touch VendorSphere production or development collections.
 */
export async function connectLabDatabase(uri = LAB_MONGO_URI) {
  mongoose.set("strictQuery", true);

  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
  return mongoose.connection;
}

export async function disconnectLabDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
