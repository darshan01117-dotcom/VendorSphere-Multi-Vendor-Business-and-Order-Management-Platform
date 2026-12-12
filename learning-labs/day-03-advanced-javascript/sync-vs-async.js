// Topic 10: Synchronous and Asynchronous JavaScript

export function runSyncVsAsyncDemo() {
  console.log("\n=== Topic 10: Synchronous vs Asynchronous JS ===");
  console.log("1. Synchronous step start");

  return new Promise((resolve) => {
    setTimeout(() => {
      console.log("3. Asynchronous timer callback finished after 50ms");
      resolve();
    }, 50);

    console.log("2. Synchronous step end (did not block waiting for timer)");
  });
}

if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, "/")}`) {
  await runSyncVsAsyncDemo();
}
