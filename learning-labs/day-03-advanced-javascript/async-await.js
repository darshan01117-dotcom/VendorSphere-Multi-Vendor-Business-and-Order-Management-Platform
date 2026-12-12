// Topic 12: Async/Await

function fetchSimulatedVendor(vendorId) {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve({ vendorId, storeName: "Apex Tech", status: "Approved" });
    }, 30);
  });
}

export async function runAsyncAwaitDemo() {
  console.log("\n=== Topic 12: Async / Await ===");
  const vendor = await fetchSimulatedVendor("vendor-1");
  console.log("Loaded vendor via async/await:", vendor);
}

if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, "/")}`) {
  await runAsyncAwaitDemo();
}
