import { disconnectLabDatabase } from "./connect-db.js";
import { runCollectionsAndDocsDemo } from "./student-mongo-lab.js";
import { runStudentCrudDemo } from "./student-crud.js";

async function main() {
  try {
    await runCollectionsAndDocsDemo();
    await runStudentCrudDemo();
    console.log("\nDay 8 MongoDB & Mongoose Learning Lab completed cleanly.");
  } finally {
    await disconnectLabDatabase();
  }
}

main().catch((error) => {
  console.error("Day 8 Lab Error:", error.message);
  process.exit(1);
});
