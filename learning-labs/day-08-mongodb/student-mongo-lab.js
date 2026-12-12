// Topic 34: MongoDB Collections and Documents (Isolated Lab Inspection)
import { connectLabDatabase, disconnectLabDatabase } from "./connect-db.js";
import { LabStudent } from "./student.model.js";

export async function runCollectionsAndDocsDemo() {
  const conn = await connectLabDatabase();
  console.log("=== Topic 34 & 35: MongoDB Connection, Collections & Documents ===");
  console.log("Connected Database:", conn.name);
  console.log("Collection Name for LabStudent Model:", LabStudent.collection.name);

  // Reset only the isolated lab collection
  await LabStudent.deleteMany({});

  const inserted = await LabStudent.create({
    name: "Arjun Verma",
    rollNumber: "VS2026CSE01",
    department: "CSE",
    year: 3,
  });

  console.log("Stored BSON/JSON Document:", {
    _id: inserted._id,
    name: inserted.name,
    rollNumber: inserted.rollNumber,
    department: inserted.department,
    createdAt: inserted.createdAt,
  });
}

if (process.argv[1]?.endsWith("student-mongo-lab.js")) {
  runCollectionsAndDocsDemo()
    .then(() => disconnectLabDatabase())
    .catch(async (err) => {
      console.error(err);
      await disconnectLabDatabase();
      process.exit(1);
    });
}
