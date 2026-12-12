// Topic 13: Try/Catch and Callback Functions

function processOrderCallback(orderId, onComplete) {
  const result = `Order ${orderId} verified via callback`;
  onComplete(result);
}

async function unstableOperation(shouldFail) {
  if (shouldFail) {
    throw new Error("Simulated validation error inside async operation");
  }
  return "Operation succeeded cleanly";
}

export async function runTryCatchCallbacksDemo() {
  console.log("\n=== Topic 13: Try/Catch & Callbacks ===");

  processOrderCallback("ORD-1001", (message) => {
    console.log("Callback output:", message);
  });

  try {
    const ok = await unstableOperation(false);
    console.log("Try block:", ok);
    await unstableOperation(true);
  } catch (error) {
    console.log("Catch block caught safely:", error.message);
  }
}

if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, "/")}`) {
  await runTryCatchCallbacksDemo();
}
