// Topic 37: Mongoose CRUD Operations (Create, Read, Filter/Sort, Update, Delete)
import { connectLabDatabase, disconnectLabDatabase } from "./connect-db.js";
import { LabStudent } from "./student.model.js";

export async function runStudentCrudDemo() {
  await connectLabDatabase();
  console.log("\n=== Topic 36 & 37: Isolated Student Management CRUD ===");

  // Start clean inside lab_students
  await LabStudent.deleteMany({});

  // CREATE
  const createdList = await LabStudent.create([
    { name: "Divya S", rollNumber: "24IT101", department: "IT", year: 2 },
    { name: "Karthik R", rollNumber: "23CSE014", department: "CSE", year: 3 },
    { name: "Meera N", rollNumber: "25AI009", department: "AI&DS", year: 1 },
  ]);
  console.log("Created Students:", createdList.length);

  // READ ALL + FILTER + SORT
  const seniorStudents = await LabStudent.find({ year: { $gte: 2 } })
    .sort({ name: 1 })
    .select("name rollNumber department year")
    .lean();
  console.log("Filtered Students (year >= 2, sorted A-Z):", seniorStudents);

  // UPDATE
  const updated = await LabStudent.findOneAndUpdate(
    { rollNumber: "25AI009" },
    { $set: { year: 2, department: "CSE" } },
    { returnDocument: "after", runValidators: true }
  ).lean();
  console.log("Updated Meera N:", {
    rollNumber: updated.rollNumber,
    department: updated.department,
    year: updated.year,
  });

  // DELETE
  const deleted = await LabStudent.findOneAndDelete({ rollNumber: "24IT101" }).lean();
  const remainingCount = await LabStudent.countDocuments();
  console.log("Deleted:", deleted.rollNumber, "| Remaining Lab Students:", remainingCount);
}

if (process.argv[1]?.endsWith("student-crud.js")) {
  runStudentCrudDemo()
    .then(() => disconnectLabDatabase())
    .catch(async (err) => {
      console.error(err);
      await disconnectLabDatabase();
      process.exit(1);
    });
}
