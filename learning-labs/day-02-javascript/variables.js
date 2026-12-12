// Topic 6: Variables – var, let and const

export function runVariablesDemo() {
  console.log("=== Topic 6: var, let, and const ===");

  // const: cannot be reassigned after initialization
  const platformName = "VendorSphere";

  // let: block-scoped and can be reassigned
  let activeDay = 2;
  activeDay = 2; // valid reassignment

  // var: function-scoped (legacy; avoid in modern JS due to scope leakage)
  if (true) {
    var legacyVar = "Visible outside the if-block";
    let blockScopedLet = "Visible only inside this if-block";
    console.log("Inside block:", { blockScopedLet });
  }

  console.log("Platform:", platformName, "| Day:", activeDay);
  console.log("Outside block (var):", legacyVar);
}

if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, "/")}`) {
  runVariablesDemo();
}
