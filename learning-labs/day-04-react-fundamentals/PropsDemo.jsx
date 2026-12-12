// Topic 16: Props – Parent-to-Child Communication
function StudentRowChild({ name, rollNumber, department }) {
  return (
    <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm">
      <span className="font-medium text-slate-900">{name}</span>
      <span className="text-xs text-slate-600">
        {rollNumber} • {department}
      </span>
    </div>
  );
}

export default function PropsDemo() {
  const sampleStudents = [
    { rollNumber: "CS101", name: "Ananya", department: "CSE" },
    { rollNumber: "IT102", name: "Vikram", department: "IT" },
  ];

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h3 className="text-base font-bold text-slate-900">
        Topic 16: Parent-to-Child Props Communication
      </h3>
      <p className="mt-1 text-sm text-slate-600">
        Parent passes read-only student objects down to child StudentRowChild via props.
      </p>
      <div className="mt-3 space-y-2">
        {sampleStudents.map((student) => (
          <StudentRowChild
            key={student.rollNumber}
            name={student.name}
            rollNumber={student.rollNumber}
            department={student.department}
          />
        ))}
      </div>
    </section>
  );
}
