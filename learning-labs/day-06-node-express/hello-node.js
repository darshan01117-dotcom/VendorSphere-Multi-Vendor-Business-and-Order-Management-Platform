// Topic 24: What is Node.js? (JavaScript running outside the browser)
import os from "node:os";
import path from "node:path";

export function runHelloNodeDemo() {
  console.log("=== Topic 24: Node.js Outside the Browser ===");
  console.log("Node.js Version:", process.version);
  console.log("Operating System Platform:", os.platform());
  console.log("Current Working Directory:", path.basename(process.cwd()));
}

if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, "/")}`) {
  runHelloNodeDemo();
}
