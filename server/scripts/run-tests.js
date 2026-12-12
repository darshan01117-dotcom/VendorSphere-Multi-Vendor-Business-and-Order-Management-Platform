import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const serverRoot = path.resolve(__dirname, "..");
const extraArgs = process.argv.slice(2);

const result = spawnSync(
  process.execPath,
  [
    "--experimental-vm-modules",
    "./node_modules/jest/bin/jest.js",
    "--runInBand",
    ...extraArgs,
  ],
  {
    cwd: serverRoot,
    stdio: "inherit",
    env: {
      ...process.env,
      NODE_ENV: "test",
    },
  }
);

process.exit(result.status ?? 1);
