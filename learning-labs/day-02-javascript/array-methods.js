// Topic 8: Array Methods – map(), filter() and find()
import { students } from "./student-manager.js";

export function runArrayMethodsDemo() {
  console.log("\n=== Topic 8: map(), filter(), and find() ===");

  // map(): transform every element into a new array
  const upperNames = students.map((student) => student.name.toUpperCase());
  console.log("map() -> Uppercase names:", upperNames);

  // filter(): keep only matching elements
  const topScorers = students.filter((student) => student.score >= 85);
  console.log(
    "filter() -> Students scoring >= 85:",
    topScorers.map((s) => `${s.name} (${s.score})`)
  );

  // find(): return the first matching element
  const meera = students.find((student) => student.name === "Meera");
  console.log("find() -> Found Meera:", meera);
}

if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, "/")}`) {
  runArrayMethodsDemo();
}
