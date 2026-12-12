// Topic 7: Functions and Arrays – Store and process student names

export const studentNames = ["Arjun", "Divya", "Karthik", "Meera", "Sathish"];

export const students = [
  { id: 101, name: "Arjun", department: "CSE", score: 88 },
  { id: 102, name: "Divya", department: "IT", score: 92 },
  { id: 103, name: "Karthik", department: "ECE", score: 74 },
  { id: 104, name: "Meera", department: "CSE", score: 95 },
  { id: 105, name: "Sathish", department: "AI&DS", score: 81 },
];

export function displayStudentNames(names) {
  console.log("Stored Student Names:");
  for (let i = 0; i < names.length; i += 1) {
    console.log(`  ${i + 1}. ${names[i]}`);
  }
}

export function displayStudentDetails(student) {
  console.log(
    `ID: ${student.id} | Name: ${student.name} | Dept: ${student.department} | Score: ${student.score}`
  );
}

export function runStudentManagerDemo() {
  console.log("\n=== Topic 7: Functions and Arrays (Student Manager) ===");
  displayStudentNames(studentNames);
  console.log("Student Details:");
  students.forEach(displayStudentDetails);
}

if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, "/")}`) {
  runStudentManagerDemo();
}
